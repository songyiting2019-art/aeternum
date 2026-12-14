// Offline sky visibility. No third-party libraries or native code in the page.
// Input triangles are already transformed to the very same world as the walk.
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <thread>
#include <vector>
#include <numeric>
#include <stdexcept>
using namespace std;
constexpr float INF=1e12f,range=9.f;
struct Vec {
    float x,y,z;
    Vec operator+(Vec b) const {return {x+b.x,y+b.y,z+b.z};}
    Vec operator-(Vec b) const {return {x-b.x,y-b.y,z-b.z};}
    Vec operator*(float t) const {return {x*t,y*t,z*t};}
    float dot(Vec b) const {return x*b.x+y*b.y+z*b.z;}
    Vec cross(Vec b) const {return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
    Vec normal() const {return *this*(1.f/sqrtf(max(1e-12f,dot(*this))));}
    float axis(int k) const {return k==0?x:k==1?y:z;}
};
struct Face {Vec a,b,c;float tag;Vec albedo;};
static_assert(sizeof(Face)==52);
struct Triangle {Vec a,e,f,center; int source;};
struct Light {
    Vec pigment;
    float sky=0,noon=0,dusk=0;
};
struct Hit {float distance;int index;};
struct AABB {
    Vec lo{INF,INF,INF},hi{-INF,-INF,-INF};
    void add(Vec a){
        lo={min(lo.x,a.x),min(lo.y,a.y),min(lo.z,a.z)};
        hi={max(hi.x,a.x),max(hi.y,a.y),max(hi.z,a.z)};
    }
    int split() const {
        Vec d=hi-lo;
        return d.x>d.y&&d.x>d.z?0:d.y>d.z?1:2;
    }
    bool hit(Vec base,Vec inv,float dist) const {
        Vec a=lo-base,b=hi-base;
        float x=a.x*inv.x,X=b.x*inv.x,y=a.y*inv.y,Y=b.y*inv.y,z=a.z*inv.z,Z=b.z*inv.z;
        return max(max(min(x,X),min(y,Y)),max(min(z,Z),0.f))<=
               min(min(max(x,X),max(y,Y)),min(max(z,Z),dist));
    }
};
struct Node {AABB box;int l=0,r=0,begin=0,end=0,axis=0;};
struct BVH {
    vector<Node> nodes;
    vector<Triangle> faces;
    vector<Light> sources;
    int build(int begin,int end){
        int ix=nodes.size();
        nodes.push_back(Node{});
        AABB bounds,centers;
        for(int i=begin;i<end;i++){
            const auto &t=faces[i];
            bounds.add(t.a);bounds.add(t.a+t.e);bounds.add(t.a+t.f);centers.add(t.center);
        }
        nodes[ix].box=bounds;
        if(end-begin<=6){nodes[ix].begin=begin;nodes[ix].end=end;return ix;}
        int split=centers.split(),mid=(begin+end)/2;
        auto less=[split](const auto &a,const auto &b){return a.center.axis(split)<b.center.axis(split);};
        nth_element(faces.begin()+begin,faces.begin()+mid,faces.begin()+end,less);
        nodes[ix].axis=split;
        auto l=build(begin,mid),r=build(mid,end);
        nodes[ix].l=l;nodes[ix].r=r;
        return ix;
    }
    Hit trace(Vec start,Vec dir,float limit=range) const {
        int stack[64]={0},count=1;
        auto inv=[](float a){return abs(a)<1e-8f?1e8f:1.f/a;};
        Vec recip{inv(dir.x),inv(dir.y),inv(dir.z)};
        float best=limit;int index=-1;
        while(count){
            const auto &node=nodes[stack[--count]];
            if(!node.box.hit(start,recip,best))continue;
            if(node.l){
                bool forward=dir.axis(node.axis)>0;
                stack[count++]=forward?node.r:node.l;
                stack[count++]=forward?node.l:node.r;
            } else for(int k=node.begin;k<node.end;k++){
                const auto &f=faces[k];
                Vec p=dir.cross(f.f),s=start-f.a;
                float d=p.dot(f.e);
                if(abs(d)<1e-9f)continue;
                float u=s.dot(p)/d;
                if(u<0||u>1)continue;
                Vec q=s.cross(f.e);
                float v=dir.dot(q)/d;
                if(v<0||u+v>1)continue;
                float t=f.f.dot(q)/d;
                if(t>.004f&&t<best){best=t;index=k;}
            }
        }
        return {best,index};
    }
};
// For a single diffuse bounce, measure incoming light on each secondary
// surface once. Store the three basis illuminants separately so the light
// can change colour and direction without recolouring the albedo at runtime.
void lightSurfaces(BVH& tree){
    const Vec noon=Vec{-.74,1.23,.76}.normal(),dusk=Vec{.995,.411,.266}.normal();
    atomic<int> next{0};
    auto worker=[&]{
        for(int k;(k=next.fetch_add(128))<(int)tree.faces.size();){
            for(int i=k;i<min(k+128,(int)tree.faces.size());i++){
                auto& tr=tree.faces[i];
                auto& src=tree.sources[i];
                Vec n=tr.e.cross(tr.f).normal(),o=tr.center+n*.013f;
                auto solar=[&](Vec dir){
                    float incidence=n.dot(dir);
                    if(incidence<=0)return 0.f;
                    float sum=0;
                    for(Vec corner:{tr.a,tr.a+tr.e,tr.a+tr.f}){
                        Vec start=o+(corner-tr.center)*.55f;
                        if(tree.trace(start,dir,96).index<0)sum+=incidence/3;
                    }
                    return sum;
                };
                src.noon=solar(noon);src.dusk=solar(dusk);
                Vec u=(abs(n.y)<.91f?Vec{0,1,0}:Vec{1,0,0}).cross(n).normal(),v=n.cross(u);
                for(int j=0;j<8;j++){
                    float q=(j+.5f)/8,r=sqrtf(q),a=j*2.39996f+i*.017f;
                    Vec dir=n*sqrtf(1-q)+(u*cosf(a)+v*sinf(a))*r;
                    float d=tree.trace(o,dir,14).distance;
                    src.sky+=(.08f+.92f*sqrtf(d/14))*(.61f+.39f*dir.y)/8;
                }
            }
        }
    };
    vector<thread> threads;
    for(unsigned k=1;k<clamp(thread::hardware_concurrency(),2u,12u);k++)threads.emplace_back(worker);
    for(auto &t:threads)t.join();
}
struct Pixel {
    Vec p{},n{},colour[3]{};
    float light=1;
    int type=0;
    bool active=false;
};
struct Plane {
    int w,h;
    vector<Pixel> pix;
    Plane(int nx,int ny):w(nx),h(ny),pix(w*h){}
    Pixel& at(int x,int y){return pix[y*w+x];}
    void save(const string &name){
        ofstream file(name+".ppm",ios::binary);
        file<<"P6\n"<<w<<" "<<h<<"\n255\n";
        for(int y=h-1;y>=0;y--)for(int x=0;x<w;x++){
            auto& a=at(x,y);
            float s=0,m=0;
            // Suppress ray noise, stopping at corners and across risers.
            for(int j=max(0,y-2);j<=min(h-1,y+2);j++)for(int i=max(0,x-2);i<=min(w-1,x+2);i++){
                auto &b=at(i,j);
                if(!b.active)continue;
                float dl=a.light-b.light;
                float r=(j-y)*(j-y)+(i-x)*(i-x);
                float weight=expf(-.56f*r-12.f*dl*dl);
                if(a.active&&abs((b.p-a.p).dot(a.n))>.095)weight*=.05f;
                s+=weight*b.light;m+=weight;
            }
            int value=lround(clamp(m>0?s/m:1.f,0.f,1.f)*255.f);
            for(int i=0;i<3;i++)file.put(char(value));
        }
        if(!file)throw runtime_error("write failed");
        cerr<<name<<" "<<w<<"x"<<h<<endl;
    }
    void indirect(const string &name){
        // Half-resolution bands in one texture. Filter in linear light on
        // the original receiver plane before compressing the dynamic range.
        ofstream file(name+".ppm",ios::binary);
        file<<"P6\n"<<w/2<<" "<<3*h/2<<"\n255\n";
        for(int band=2;band>=0;band--)for(int y=h-2;y>=0;y-=2)for(int x=0;x<w;x+=2){
            Vec sum{};float weights=0;auto &a=at(x,y);
            for(int j=max(y-4,0);j<min(y+6,h);j++)for(int i=max(x-4,0);i<min(x+6,w);i++){
                auto &b=at(i,j);
                if(!b.active)continue;
                float dx=i-x-.5f,dy=j-y-.5f;
                float weight=expf(-.167f*(dx*dx+dy*dy));
                if(a.active&&abs((b.p-a.p).dot(a.n))>.19)weight*=.04f;
                sum=sum+b.colour[band]*weight;
                weights+=weight;
            }
            for(int k=0;k<3;k++){
                float value=sum.axis(k)/max(.0001f,weights);
                file.put(char(lround(255*sqrtf(clamp(2.0f*value,0.f,1.f)))));
            }
        }
        if(!file)throw runtime_error("write failed");
        cerr<<name<<" "<<w/2<<"x"<<3*h/2<<endl;
    }
    void margins(){
        // Ground class and height for joints at the edges of streets.
        ofstream file("margins.ppm",ios::binary);
        file<<"P6\n"<<w<<" "<<h<<"\n255\n";
        for(int y=h-1;y>=0;y--)for(int x=0;x<w;x++){
            auto &p=at(x,y);
            float soil=0,stone=0,base=p.p.y;
            for(int j=max(y-5,0);j<=min(y+5,h-1);j++)for(int i=max(x-5,0);i<=min(x+5,w-1);i++){
                auto &b=at(i,j);
                if(!b.active||abs(b.p.y-p.p.y)>1.12f)continue;
                float d=sqrtf(float((i-x)*(i-x)+(j-y)*(j-y)));
                if(b.type==1)soil=max(soil,1.f-.172f*d);
                else stone=max(stone,1.f-.172f*d);
                if(d<3.6f)base=min(base,b.p.y+.06f*d);
            }
            for(float value:{soil,base/42,stone})file.put(char(lround(255*clamp(value,0.f,1.f))));
        }
    }
    void bake(const BVH& tree,int rays){
        vector<Vec> ring;
        for(int i=0;i<rays;i++){
            float q=(i+.5f)/rays,r=sqrtf(q),a=i*2.39996323f;
            ring.push_back({cosf(a)*r,sinf(a)*r,sqrtf(1-q)});
        }
        atomic<int> row{0};
        auto worker=[&]{
            for(int j;(j=row++)<h;)for(int i=0;i<w;i++){
                Pixel &a=at(i,j);if(!a.active)continue;
                Vec n=a.n,o=a.p+n*.014f;
                Vec u=(abs(n.y)<.91f?Vec{0,1,0}:Vec{1,0,0}).cross(n).normal(),v=n.cross(u);
                float angle=i*2.39996f+j*3.88332f+i*j*.0021f;
                float co=cosf(angle),si=sinf(angle);
                Vec t=u*co+v*si,b=v*co-u*si;
                float loss=0;
                for(auto ray:ring){
                    Vec dir=t*ray.x+b*ray.y+n*ray.z;
                    Hit hit=tree.trace(o,dir,17.f);
                    if(hit.index<0)continue;
                    float d=hit.distance;
                    loss+=max(0.f,1.f-d/range)/sqrtf(1.f+d*.92f);
                    const auto &s=tree.sources[hit.index];
                    Vec c=s.pigment*((1-d/17)/(rays*(1+.065f*d)));
                    a.colour[0]=a.colour[0]+c*s.sky;
                    a.colour[1]=a.colour[1]+c*s.noon;
                    a.colour[2]=a.colour[2]+c*s.dusk;
                }
                a.light=1.f-loss/rays;
            }
        };
        vector<thread> threads;
        auto n=clamp(thread::hardware_concurrency(),2u,12u)-1;
        for(unsigned k=0;k<n;k++)threads.emplace_back(worker);
        for(auto &t:threads)t.join();
    }
};

int main(int argc,char** argv){
    if(argc!=2)return 1;
    int columns,rows,width,height,count;
    int left,start,xsize,zsize;
    float foot;
    ifstream config("survey.txt");
    config>>columns>>rows>>width>>height>>foot>>count>>left>>start>>xsize>>zsize;
    if(!config||count<1||count>columns*rows)throw runtime_error("invalid lot survey");
    const int detail=12,ground=8,rays=stoi(argv[1]);
    Plane walls(columns*width*detail,rows*height*detail),road(xsize*ground,zsize*ground);
    for(int k=0;k<count;k++){
        float x,y,z,nx,nz,w,h,g;
        config>>x>>y>>z>>nx>>nz>>w>>h>>g;
        if(!config)throw runtime_error("invalid facade");
        for(int j=0;j<height*detail;j++)for(int i=0;i<width*detail;i++){
            float u=(i+.5f)/detail-.5f*width,v=(j+.5f)/detail-foot;
            if(abs(u)>w*.5+.25||v<-.38||v>h+.22+g*(1.f-abs(u)/(w*.5f)))continue;
            Pixel &a=walls.at(k%columns*width*detail+i,k/columns*height*detail+j);
            a.p={x+nz*u,y+v,z-nx*u};a.n={nx,0,nz};a.active=true;
        }
    }
    BVH tree;
    ifstream input("triangles.bin",ios::binary);
    Face f{};
    while(input.read((char*)&f,sizeof(f))){
        auto p=f.a,e=f.b-p,r=f.c-p;
        tree.faces.push_back({p,e,r,(p+f.b+f.c)*(1.f/3),int(tree.sources.size())});
        tree.sources.push_back({f.albedo});
        if(f.tag<.5f||f.tag>3.5f)continue;
        auto n=e.cross(r).normal();
        if(n.y<(f.tag<1.5f?.17f:.68f))continue;
        auto sx=[&](float x){return int((x-left)*ground);};
        auto sz=[&](float z){return int((z-start)*ground);};
        int x0=max(0,sx(min({p.x,f.b.x,f.c.x}))),x1=min(road.w-1,sx(max({p.x,f.b.x,f.c.x})));
        int z0=max(0,sz(min({p.z,f.b.z,f.c.z}))),z1=min(road.h-1,sz(max({p.z,f.b.z,f.c.z})));
        float det=e.x*r.z-r.x*e.z;
        for(int j=z0;j<=z1;j++)for(int i=x0;i<=x1;i++){
            float dx=(i+.5f)/ground+left-p.x,dz=(j+.5f)/ground+start-p.z;
            float u=(dx*r.z-dz*r.x)/det,v=(dz*e.x-dx*e.z)/det;
            if(min(u,v)<-.0001f||u+v>1.0001f)continue;
            Pixel &a=road.at(i,j);
            Vec point=p+e*u+r*v;
            if(point.y<-.2f||point.y>42.f||(a.active&&a.p.y>point.y))continue;
            a.p=point;a.n=n;a.active=true;a.type=int(f.tag);
        }
    }
    if(tree.faces.empty())throw runtime_error("empty triangle data");
    cerr<<"BVH "<<tree.faces.size()<<" triangles, "<<rays<<" rays/pixel"<<endl;
    // Sorting triangles must preserve their material assignment.
    tree.build(0,int(tree.faces.size()));
    vector<Light> ordered;ordered.reserve(tree.sources.size());
    for(const auto &t:tree.faces)ordered.push_back(tree.sources[t.source]);
    tree.sources.swap(ordered);
    lightSurfaces(tree);
    walls.bake(tree,rays);walls.save("eaves");walls.indirect("return-walls");
    road.bake(tree,rays);road.save("lanes");road.indirect("return-land");
    road.margins();
}
