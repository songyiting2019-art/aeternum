// Measurements of the glass globe itself, in town metres. Nothing here
// knows about the valley inside. A new world supplies its own numbers.
// radius: inner sky dome. centerY: dome centre above the lake plane.
// shellRadius: outer glass. mountDrop: how far the walnut foot sits below.
export const radius=156.5, centerY=26;
// Put the underside of the turned walnut foot exactly on the writing desk.
// The town is measured in metres, the outside radius on the desk is 66 cm.
export const shellRadius=radius+3.7,miniScale=.66/shellRadius,mountDrop=15.6;
export const footY=2.7-mountDrop-36.7*1.74;
