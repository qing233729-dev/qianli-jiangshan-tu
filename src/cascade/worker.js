// 先完成一遍可操作的小画，再在后台画大幅。两幅各自从头落笔。
async function paint(scale, report, deliver, yieldThread=false) {
  S=scale;
  const sheet=canvas(W*S,H*S);
  C=context(sheet);
  const steps=[
    [ground,distance],
    [crown,facets],
    [hamlet,westHills],
    [eastHills,waterfall,middleSpur],
    [eastBank,stream,near,patina],
    [silk]
  ];
  for(let i=0;i<steps.length;i++) {
    report(i);
    if(yieldThread) await new Promise(done=>setTimeout(done,16));
    steps[i].forEach(fn=>fn());
  }
  deliver(sheet);
  C=null;
}

if(typeof document==='undefined') {
  self.onmessage=async ({data:resolution})=>{
    for(const s of [1.25,resolution]) {
      await paint(s,step=>self.postMessage({step,s}),sheet=>{
        const bitmap=sheet.transferToImageBitmap();
        self.postMessage({bitmap,s},[bitmap]);
        sheet.width=1;
      });
    }
    self.close();
  };
}
