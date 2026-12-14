import { memo } from "react";

// A deterministic skyline keeps server and client markup identical.
const towers = Array.from({ length: 46 }, (_, i) => {
  const x = i * 21;
  const h = 20 + ((i * 47) % 73) + (i % 8 === 0 ? 53 : 0);
  return { x, y: 214 - h * (Math.abs(x - 572) < 116 ? .46 : 1), w: 12 + (i * 17) % 16 };
});

export const CircuitScene = memo(function CircuitScene() {
  return (
    <svg className="circuit-scene" aria-hidden="true" viewBox="0 0 960 360" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="cm-sky" x2="0" y2="1">
          <stop stopColor="#090e21" />
          <stop offset=".34" stopColor="#372375" />
          <stop offset=".62" stopColor="#fa6291" />
          <stop offset=".7" stopColor="#492d77" />
          <stop offset="1" stopColor="#0d0b28" />
        </linearGradient>
        <linearGradient id="cm-sun" x2="0" y2="1">
          <stop stopColor="#fff8ad" /><stop offset=".44" stopColor="#ffb568" /><stop offset="1" stopColor="#ff3374" />
        </linearGradient>
        <linearGradient id="cm-body" x2=".23" y2="1">
          <stop stopColor="#ffb1ed" /><stop offset=".08" stopColor="#864ddd" />
          <stop offset=".4" stopColor="#211445" /><stop offset=".48" stopColor="#8277f6" />
          <stop offset=".55" stopColor="#272054" /><stop offset="1" stopColor="#08081d" />
        </linearGradient>
        <linearGradient id="cm-glass" x2=".55" y2="1">
          <stop stopColor="#8abfff" /><stop offset=".24" stopColor="#39265a" /><stop offset="1" stopColor="#080919" />
        </linearGradient>
        <radialGradient id="cm-haze">
          <stop stopColor="#ff8c62" stopOpacity=".75" /><stop offset="1" stopColor="#ff247c" stopOpacity="0" />
        </radialGradient>
        <pattern id="cm-windows" width="9" height="14" patternUnits="userSpaceOnUse">
          <path stroke="#9388ff" d="M1 3h4M1 6h2M6 10h2" /><path stroke="#ff82bf" d="M5 6h1" />
        </pattern>
        <mask id="cm-blinds">
          <rect width="960" height="360" fill="white" />
          {[107,119,132,146,161,177,194].map((y,i) => <rect key={y} x="455" y={y} width="245" height={1+i} />)}
        </mask>
      </defs>
      <rect width="960" height="360" fill="url(#cm-sky)" />
      <circle cx="568" cy="140" r="268" fill="url(#cm-haze)" />
      {Array.from({length: 64}, (_,i) => <circle key={i} cx={(i*251)%950} cy={i*i%118} r={i%7 ? .75 : 1.4} fill="#d1ceff" opacity=".6" />)}
      <g className="circuit-sun">
        <circle cx="568" cy="137" r="98" fill="url(#cm-sun)" mask="url(#cm-blinds)" />
        <circle cx="568" cy="137" r="108" stroke="#ffe5b9" strokeOpacity=".23" fill="none" />
      </g>
      <path fill="#572e77" d="M0 196L208 95l98 55 49-22 64 49 26-20 91 42 22-10 34 7 98-60 24 15 69-37 63 15 114-58v170H0Z" />
      <g fill="#261b55">
        {towers.map(({x,y,w},i) => <g key={x}>
          <rect x={x} y={y} width={w} height={220-y} />
          {i%4===0 && <path stroke="#392459" strokeWidth="2" d={"M"+(x+w/2)+" "+y+"v-20"} />}
          <rect x={x+3} y={y+5} width={w-5} height={209-y} fill="url(#cm-windows)" opacity={i%3 ? .68 : .3} />
        </g>)}
      </g>
      <path fill="#100f2d" d="M0 209V96h76v22h63v-4h38v59h50v-46h46v36h37V54l28-12v141h20v-67h29v82h54v-22h22v32h21v-15h18v18h181v-29h42v24h30v-56h29v39h40V50l46-22v168h18V95h33v45h39v92H0Z" />
      <path fill="#7261f5" d="M315 58h2v118h-2zM327 59h2v94h-2zM833 56l5-2v107h-5zM845 51l5-2v107h-5z" />
      <path fill="#ff4e92" d="M365 122h17v3h-17zm0 8h17v2h-17zm0 7h17v2h-17zM824 50l46-22v3l-46 23z" />
      <path fill="#151233" d="M0 217h960v143H0z" />
      <path fill="#402071" d="M0 217h530L0 341zM960 217H621l339 112Z"/>
      <path fill="#100e26" d="M0 168l533 49-533 50zm960 9-342 40 342 50z"/>
      <g stroke="#a59aff" fill="none">
        <path d="M0 187l531 30L0 247m960-51-342 21 342 30" strokeWidth="2" />
        <path stroke="#ff4786" strokeWidth="4" d="M0 221l530-4m430 5-338-5" />
        <path stroke="#ee83fb" d="M0 267l530-50m430 50-339-50M0 354l541-137m419 135L610 217" />
      </g>
      <g className="circuit-lanes" fill="none" stroke="#a6bbff" strokeWidth="3" strokeDasharray="47 33">
        <path d="M556 218L170 360M594 218l290 142" />
      </g>
      <path fill="#9967ed" opacity=".55" d="M547 218L39 360H0zm53 0 360 132v10zM0 284l376-44L0 300zm960 8L760 249l200 30z"/>
      <ellipse cx="579" cy="329" rx="238" ry="35" fill="url(#cm-haze)" />
      <g className="circuit-car">
        <ellipse cx="578" cy="318" rx="177" ry="12" fill="#080719" />
        {[432,686].map(x=><rect key={x} x={x} y="267" rx="8" width="37" height="57" fill="#060511" />)}
        <path d="M427 288l-5-34 8-18 26-10 44-40q12-10 76-10t77 10l43 40 26 10 9 18-6 34-15 18H438Z" fill="url(#cm-body)" stroke="#b890ff" strokeWidth="2" />
        <path d="M459 228l47-38q19-5 70-5t71 5l47 38z" fill="url(#cm-glass)" stroke="#d89eff" />
        <path d="M521 191l-25 31h14l27-31zm92 0 19 31h23l-25-31z" fill="#c2b0ff" opacity=".19" />
        <path d="M451 230l-27-4-7-8 24-1 18 11m243 2 27-4 7-8-24-1-18 11" fill="#10112b" stroke="#d98ffd" />
        <path d="M429 245h294l-5 21-35 6H470l-35-6Z" fill="#09081c" />
        <path d="M431 238l58 3h176l57-3M458 238v-9m236 9v-9" stroke="#121027" strokeWidth="6" />
        <path d="M423 230l-7-10h6l7 6h295l7-6h6l-7 10z" fill="#120e24" stroke="#af87f6" />
        <path d="M435 250l88 4 11 9-96-5zm283 0-88 4-11 9 96-5z" fill="#ff125c" className="circuit-lights"/>
        <path d="M437 251l85 4m194-4-85 4" stroke="#fff1cd" strokeWidth="2.5"/>
        <path d="M557 254h39l-20 5z" fill="#a392ee"/>
        <path d="M432 277l47 7 22 14h151l22-14 47-7-11 28-56 9H499l-56-9z" fill="#07071a" />
        <path d="M438 276l55 5m222-5-55 5M500 308h153" stroke="#766def" strokeWidth="3" />
        {[464,487,665,688].map(x=><circle key={x} cx={x} cy="296" r="8" stroke="#758ded" strokeWidth="2.5" fill="#121324" />)}
        <rect x="551" y="273" width="50" height="18" rx="2" fill="#c3caff"/>
        <text x="576" y="286" fontFamily="monospace" fontWeight="bold" fontSize="12" textAnchor="middle" fill="#080b21">C++</text>
      </g>
    </svg>
  );
});
