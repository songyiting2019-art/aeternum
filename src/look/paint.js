// Wall, slate and joinery. The two shops and each street front have their
// own combination. The index follows the existing lot seed, never a new draw.
const chalk=[0xffe4bc,0xc85a42,0x694335];
const bay=[0xb4d4cd,0x356274,0x174c51];
const blush=[0xf3b897,0x88434a,0x6e313c];
const butter=[0xf2cf87,0x4d6484,0x294253];
const sage=[0xc0d1ad,0x935444,0x34504d];
const pearl=[0xffebd5,0x327171,0x375264];
const wisteria=[0xc6bfde,0x4a5078,0x493b58];
const honey=[0xf5cd92,0xbb5437,0x5e3932];
const sky=[0xb1c9de,0xb05848,0x384b66];
const paint=[
  chalk,honey,pearl,blush,sage,sky,chalk,bay,butter,wisteria,
  honey,pearl,chalk,bay,sage,butter,blush,honey,pearl,sky,
  chalk,sage,wisteria,chalk,pearl,sky,butter,honey,blush,bay,
  honey,sage,chalk,wisteria,blush,pearl,sky,chalk,butter
];
export function paintHouse(seed,shop){
  if(shop==='cafe')return [0xffdfa8,0xad4241,0x923247];
  if(shop==='clock')return [0xbee1d9,0x27677b,0x114d55];
  if(seed===8)return [0xc36549,0x364566,0x4f3442];
  if(seed===28)return [0xdb7d5a,0x365f77,0x483942];
  return paint[seed%paint.length];
}
