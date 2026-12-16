// Per additional channel, USD. Annual tiers are quoted independently.
// https://support.buffer.com/articles/buffer-pricing-and-features-6pJrOPuzIt
function channelPrice(plan, period, channels) {
  if (!['essentials','team'].includes(plan) || !['year','month'].includes(period)
    || !Number.isInteger(channels) || channels<1 || channels>9999) throw new RangeError('Invalid plan or channels');
  const bands = [
    {size:10, month:[6,12], year:[60,120]},
    {size:15, month:[4,4], year:[40,40]},
    {size:25, month:[3,3], year:[30,30]},
    {size:Infinity, month:[1,2], year:[20,20]}
  ];
  let total=0;
  for (const band of bands) {
    const units=Math.min(channels,band.size);
    total+=units*band[period][plan==='team'?1:0];
    channels-=units;
  }
  return total;
}
if (typeof module!=='undefined') module.exports=channelPrice;
