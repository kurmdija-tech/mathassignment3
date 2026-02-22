document.getElementById("tabs").addEventListener("click", (e) => {
  const btn = e.target.closest(".tab");
  if (!btn) return;

  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));

  btn.classList.add("active");
  document.getElementById(btn.dataset.panel).classList.add("active");

  if (window.MathJax) MathJax.typesetPromise().catch(()=>{});
});


function renderMath(id, html){
  const el = document.getElementById(id);
  el.innerHTML = html;
  if (window.MathJax) MathJax.typesetPromise([el]).catch(()=>{});
}

function fmt(n){
  if (!Number.isFinite(n)) return String(n);
  const a = Math.abs(n);
  if (a !== 0 && (a < 1e-6 || a > 1e6)) return n.toExponential(6);
  return n.toFixed(9).replace(/0+$/,'').replace(/\.$/,'');
}

function factorial(n){
  let f=1;
  for(let i=2;i<=n;i++) f*=i;
  return f;
}


function toJS(expr){
  let s = expr.trim();

  // power
  s = s.replace(/\^/g, "**");

  // ln -> log
  s = s.replace(/\bln\s*\(/g, "Math.log(");

  // trig/other without Math.
  s = s.replace(/\b(sin|cos|tan|asin|acos|atan|sqrt|exp|log|abs)\s*\(/g, (_,fn)=>`Math.${fn}(`);

  // constants
  s = s.replace(/\bpi\b/gi, "Math.PI");
  s = s.replace(/\be\b/g, "Math.E");

  return s;
}

function parseFunction(expr){
  return new Function("x", `return (${expr});`);
}

// numerical derivative central difference
function d1(f, x, h){
  return (f(x+h)-f(x-h))/(2*h);
}

// higher derivative (recursive central difference)
function derivative(f, x, order, h){
  if(order===0) return f(x);
  if(order===1) return d1(f,x,h);
  const g = (t)=>derivative(f,t,order-1,h);
  return d1(g,x,h);
}

document.getElementById("t_run").addEventListener("click", ()=>{
  const type = document.getElementById("t_type").value;
  const raw = document.getElementById("t_fx").value.trim();
  const expr = toJS(raw);

  let a = Number(document.getElementById("t_a").value);
  const x = Number(document.getElementById("t_x").value);
  const n = Number(document.getElementById("t_n").value);
  const h = Number(document.getElementById("t_h").value);

  if (type === "maclaurin") a = 0;

  try{
    const f = parseFunction(expr);

    let derivList = "";
    let termsList = "";
    let sum = 0;

    for(let k=0;k<=n;k++){
      const fk = derivative(f,a,k,h);
      const pow = Math.pow(x-a,k);
      const fact = factorial(k);
      const term = fk * pow / fact;
      sum += term;

      derivList += `<li>\\(f^{(${k})}(${fmt(a)}) \\approx ${fmt(fk)}\\)</li>`;
      termsList += `
        <li>
          \\(\\text{Term }k=${k}: \\frac{f^{(${k})}(a)}{${k}!}(x-a)^{${k}}
          = \\frac{${fmt(fk)}}{${fact}}(${fmt(x-a)})^{${k}}
          = ${fmt(term)}\\)
        </li>
      `;
    }

    const trueVal = f(x);
    const actualErr = Math.abs(trueVal - sum);

    const fNext = derivative(f,a,n+1,h);
    const remEst = Math.abs(fNext*Math.pow(x-a,n+1)/factorial(n+1));

    const html = `
      <div class="step">
        <div class="step-title">Step 1: Inputs</div>
        <ul class="kv">
          <li>\\(f(x) = ${raw.replaceAll("\\","\\\\")}\\)</li>
          <li>Center \\(a = ${fmt(a)}\\)</li>
          <li>Evaluate at \\(x = ${fmt(x)}\\)</li>
          <li>Order \\(n = ${n}\\)</li>
        </ul>
      </div>

      <div class="step">
        <div class="step-title">Step 2: Derivatives at \\(a\\)</div>
        <ul class="kv">${derivList}</ul>
      </div>

      <div class="step">
        <div class="step-title">Step 3: Taylor polynomial construction</div>
        <div>\\(P_n(x)=\\sum_{k=0}^{n}\\frac{f^{(k)}(a)}{k!}(x-a)^k\\)</div>
        <div style="margin-top:8px;">Terms:</div>
        <ul class="kv">${termsList}</ul>
      </div>

      <div class="step">
        <div class="step-title">Step 4: Polynomial value</div>
        <div>\\(P_${n}(${fmt(x)}) \\approx ${fmt(sum)}\\)</div>
      </div>

      <div class="step">
        <div class="step-title">Step 5: True value and actual error</div>
        <div>\\(f(${fmt(x)}) \\approx ${fmt(trueVal)}\\)</div>
        <div>\\(\\text{Error}_{actual} = |f(x)-P_n(x)| \\approx ${fmt(actualErr)}\\)</div>
      </div>

      <div class="step">
        <div class="step-title">Step 6: Remainder estimate (next term magnitude)</div>
        <div>\\(|R_n(x)| \\approx \\left|\\frac{f^{(n+1)}(a)}{(n+1)!}(x-a)^{n+1}\\right|\\)</div>
        <div>\\(f^{(${n+1})}(a) \\approx ${fmt(fNext)}\\)</div>
        <div>\\(|R_${n}(${fmt(x)})| \\approx ${fmt(remEst)}\\)</div>
      </div>
    `;
    renderMath("t_out", html);
  }catch(err){
    renderMath("t_out", `<div class="step"><div class="step-title">Error</div><div>${err.message}</div></div>`);
  }
});


function parseMatrix(text){
  const rows = text.split("\n").map(r=>r.trim()).filter(Boolean);
  const A = rows.map(r=>r.split(/\s+/).map(Number));
  const n = A.length;
  if(n===0) throw new Error("Matrix A is empty.");
  for(const row of A){
    if(row.length!==n) throw new Error("Matrix A must be square.");
    if(row.some(v=>!Number.isFinite(v))) throw new Error("Matrix A has invalid numbers.");
  }
  return A;
}
function parseVector(text,n){
  const rows = text.split("\n").map(r=>r.trim()).filter(Boolean);
  if(rows.length!==n) throw new Error(`Vector b must have exactly ${n} rows.`);
  const b = rows.map(Number);
  if(b.some(v=>!Number.isFinite(v))) throw new Error("Vector b has invalid numbers.");
  return b;
}
function parseX0(text,n){
  const parts = text.split(",").map(s=>s.trim()).filter(Boolean).map(Number);
  if(parts.length!==n) throw new Error(`Initial guess must have ${n} values.`);
  if(parts.some(v=>!Number.isFinite(v))) throw new Error("Initial guess has invalid numbers.");
  return parts;
}
function normInf(v){ return Math.max(...v.map(x=>Math.abs(x))); }

document.getElementById("l_run").addEventListener("click", ()=>{
  const method = document.getElementById("l_method").value;
  const Atext = document.getElementById("l_A").value;
  const btext = document.getElementById("l_b").value;
  const x0text = document.getElementById("l_x0").value;
  const iters = Number(document.getElementById("l_iters").value);
  const tol = Number(document.getElementById("l_tol").value);

  try{
    const A = parseMatrix(Atext);
    const n = A.length;
    const b = parseVector(btext,n);
    let x = parseX0(x0text,n);

    // dominance
    let dd = "";
    for(let i=0;i<n;i++){
      const diag = Math.abs(A[i][i]);
      const sum = A[i].reduce((acc,v,j)=> acc + (j===i?0:Math.abs(v)), 0);
      dd += `<li>Row ${i+1}: \\(|a_{${i+1}${i+1}}|=${fmt(diag)}\\) and \\(\\sum_{j\\ne i}|a_{ij}|=${fmt(sum)}\\) ${diag>sum ? "&#10003;" : ""}</li>`;
    }

    // rearranged equations
    let rearr = "";
    for(let i=0;i<n;i++){
      let rhs = `\\frac{1}{${fmt(A[i][i])}}\\Big(${fmt(b[i])}`;
      for(let j=0;j<n;j++){
        if(j===i) continue;
        const aij = A[i][j];
        const sign = (-aij)>=0 ? "+" : "-";
        rhs += ` ${sign} ${fmt(Math.abs(aij))}\\,x_${j+1}`;
      }
      rhs += "\\Big)";
      rearr += `<li>\\(x_${i+1} = ${rhs}\\)</li>`;
    }

    // iterations
    let table = "";
    let stopAt = null;

    for(let k=1;k<=iters;k++){
      const old = x.slice();
      const xNew = x.slice();

      if(method==="jacobi"){
        for(let i=0;i<n;i++){
          let sum = 0;
          for(let j=0;j<n;j++){
            if(j===i) continue;
            sum += A[i][j]*old[j];
          }
          if(A[i][i]===0) throw new Error(`A[${i+1},${i+1}] is zero.`);
          xNew[i] = (b[i]-sum)/A[i][i];
        }
      }else{
        for(let i=0;i<n;i++){
          let sum = 0;
          for(let j=0;j<n;j++){
            if(j===i) continue;
            sum += A[i][j]*xNew[j];
          }
          if(A[i][i]===0) throw new Error(`A[${i+1},${i+1}] is zero.`);
          xNew[i] = (b[i]-sum)/A[i][i];
        }
      }

      const diff = xNew.map((v,i)=>v-old[i]);
      const err = normInf(diff);

      table += `<tr><td>${k}</td>`;
      for(let i=0;i<n;i++) table += `<td>${fmt(xNew[i])}</td>`;
      table += `<td>${fmt(err)}</td></tr>`;

      x = xNew;

      if(tol>0 && err<tol && stopAt===null) stopAt = k;
    }

    const headerCols = Array.from({length:n}, (_,i)=>`<th>\\(x_${i+1}\\)</th>`).join("");

    const html = `
      <div class="step">
        <div class="step-title">Step 1: System form</div>
        <div>\\(A\\mathbf{x}=\\mathbf{b}\\), with \\(A\\) as ${n}×${n} and \\(\\mathbf{b}\\) as constants.</div>
      </div>

      <div class="step">
        <div class="step-title">Step 2: Diagonal dominance check</div>
        <ul class="kv">${dd}</ul>
      </div>

      <div class="step">
        <div class="step-title">Step 3: Rearranged iteration equations</div>
        <ul class="kv">${rearr}</ul>
      </div>

      <div class="step">
        <div class="step-title">Step 4: Iterations (${method==="jacobi"?"Jacobi":"Gauss-Seidel"})</div>
        <table class="table">
          <thead>
            <tr><th>Iteration</th>${headerCols}<th>\\(\\|x^{(k)}-x^{(k-1)}\\|_\\infty\\)</th></tr>
          </thead>
          <tbody>${table}</tbody>
        </table>
        ${stopAt ? `<div style="margin-top:10px;">Tolerance reached at iteration <b>${stopAt}</b>.</div>` : ``}
      </div>

      <div class="step">
        <div class="step-title">Final Approximation</div>
        <div>\\(\\mathbf{x} \\approx (${x.map(v=>fmt(v)).join(", ")})^T\\)</div>
      </div>
    `;

    renderMath("l_out", html);
  }catch(err){
    renderMath("l_out", `<div class="step"><div class="step-title">Error</div><div>${err.message}</div></div>`);
  }
});


document.getElementById("r_run").addEventListener("click", ()=>{
  const raw = document.getElementById("r_fx").value.trim();
  const expr = toJS(raw);

  const p0 = Number(document.getElementById("r_p0").value);
  const h  = Number(document.getElementById("r_h").value);
  const tol = Number(document.getElementById("r_tol").value);
  const maxIt = Number(document.getElementById("r_max").value);

  try{
    const f = parseFunction(expr);
    const fp = (x)=>d1(f,x,h);

    const test = f(p0);
    if(!Number.isFinite(test)) throw new Error("f(p0) is not finite. Check your function and p0.");

    let pPrev = p0;
    let rows = "";

    for(let n=1; n<=maxIt; n++){
      const fPrev = f(pPrev);
      const fpPrev = fp(pPrev);

      if(!Number.isFinite(fpPrev)) throw new Error("f'(p) is not finite. Try a different p0.");
      if(Math.abs(fpPrev) < 1e-12){
        throw new Error("f'(p) is too close to 0. Choose a different initial guess p0.");
      }

      const pNext = pPrev - (fPrev / fpPrev);
      const change = Math.abs(pNext - pPrev);

      rows += `
        <tr>
          <td>${n}</td>
          <td>${fmt(pPrev)}</td>
          <td>${fmt(fPrev)}</td>
          <td>${fmt(fpPrev)}</td>
          <td>${fmt(pNext)}</td>
          <td>${fmt(change)}</td>
        </tr>
      `;

      if(Math.abs(fPrev) < tol || change < tol){
        pPrev = pNext;
        break;
      }

      pPrev = pNext;
    }

    const html = `
      <div class="step">
        <div class="step-title">Step 1: Define equation</div>
        <div>Solve \\(f(x)=0\\) where \\(f(x) = ${raw.replaceAll("\\","\\\\")}\\).</div>
      </div>

      <div class="step">
        <div class="step-title">Step 2: Newton’s Method update</div>
        <div>\\(p_{n} = p_{n-1} - \\dfrac{f(p_{n-1})}{f'(p_{n-1})}\\)</div>
        <div>\\(p_0 = ${fmt(p0)}\\), tolerance \\(${tol}\\)</div>
      </div>

      <div class="step">
        <div class="step-title">Step 3: Iterations</div>
        <table class="table">
          <thead>
            <tr>
              <th>n</th>
              <th>\\(p_{n-1}\\)</th>
              <th>\\(f(p_{n-1})\\)</th>
              <th>\\(f'(p_{n-1})\\)</th>
              <th>\\(p_n\\)</th>
              <th>|\\(p_n-p_{n-1}\\)|</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>

      <div class="step">
        <div class="step-title">Final Approximation</div>
        <div>\\(p \\approx ${fmt(pPrev)}\\)</div>
        <div>\\(|f(p)| \\approx ${fmt(Math.abs(f(pPrev)))}\\)</div>
      </div>
    `;

    renderMath("r_out", html);

  }catch(err){
    renderMath("r_out", `
      <div class="step">
        <div class="step-title">Error</div>
        <div>${err.message}</div>
        <div style="margin-top:10px;">
          Examples you can type: <code>x^2-6</code>, <code>cos(x)-x</code>, <code>ln(1+x)</code>, <code>exp(x)-3</code>.
          If you get derivative-too-close, change \(p_0\) (example for <code>x^2-6</code>, use \(p_0=2\) not 0).
        </div>
      </div>
    `);
  }
});


function parsePoints(text){
  const lines=text.split("\n").map(s=>s.trim()).filter(Boolean);
  const pts=lines.map(line=>{
    const [xs,ys]=line.split(",").map(s=>s.trim());
    const x=Number(xs), y=Number(ys);
    if(!Number.isFinite(x)||!Number.isFinite(y)) throw new Error("Invalid point: "+line);
    return {x,y};
  });
  if(pts.length<2) throw new Error("Need at least 2 points.");
  const set=new Set(pts.map(p=>p.x));
  if(set.size!==pts.length) throw new Error("Duplicate x values are not allowed.");
  return pts;
}

document.getElementById("i_run").addEventListener("click", ()=>{
  const ptsText=document.getElementById("i_pts").value;
  const x=Number(document.getElementById("i_x").value);

  try{
    const pts=parsePoints(ptsText);
    let basisSteps="";
    let P=0;

    for(let i=0;i<pts.length;i++){
      const xi=pts[i].x, yi=pts[i].y;

      let Li=1;
      let parts=[];

      for(let j=0;j<pts.length;j++){
        if(j===i) continue;
        const xj=pts[j].x;
        const factor=(x-xj)/(xi-xj);
        Li*=factor;
        parts.push(`\\(\\frac{${fmt(x)}-${fmt(xj)}}{${fmt(xi)}-${fmt(xj)}}=${fmt(factor)}\\)`);
      }

      const contrib=yi*Li;
      P+=contrib;

      basisSteps += `
        <div class="step">
          <div class="step-title">Step for \\(L_${i}(x)\\)</div>
          <div>\\(x_${i}=${fmt(xi)},\\; y_${i}=${fmt(yi)}\\)</div>
          <div style="margin-top:8px;">Factors:</div>
          <ul class="kv">${parts.map(p=>`<li>${p}</li>`).join("")}</ul>
          <div>\\(L_${i}(${fmt(x)})\\approx ${fmt(Li)}\\)</div>
          <div>Contribution: \\(y_${i}L_${i} \\approx ${fmt(yi)}\\cdot ${fmt(Li)} = ${fmt(contrib)}\\)</div>
        </div>
      `;
    }

    const html=`
      <div class="step">
        <div class="step-title">Step 1: Given points</div>
        <div>${pts.map((p,i)=>`\\((x_${i},y_${i})=(${fmt(p.x)},${fmt(p.y)})\\)`).join(", ")}</div>
      </div>

      <div class="step">
        <div class="step-title">Step 2: Lagrange formula</div>
        <div>\\(P(x)=\\sum y_iL_i(x)\\), \\(L_i(x)=\\prod_{j\\ne i}\\frac{x-x_j}{x_i-x_j}\\)</div>
      </div>

      ${basisSteps}

      <div class="step">
        <div class="step-title">Final Value</div>
        <div>\\(P(${fmt(x)})\\approx ${fmt(P)}\\)</div>
      </div>
    `;
    renderMath("i_out", html);

  }catch(err){
    renderMath("i_out", `<div class="step"><div class="step-title">Error</div><div>${err.message}</div></div>`);
  }
});

document.getElementById("p_run").addEventListener("click", ()=>{
  const pick=document.getElementById("p_pick").value;

  let html="";
  if(pick==="induction_sum"){
    html=`
      <div class="step">
        <div class="step-title">Claim</div>
        <div>\\(1+2+\\cdots+n=\\frac{n(n+1)}{2}\\) for all \\(n\\ge1\\).</div>
      </div>
      <div class="step">
        <div class="step-title">Base Case</div>
        <div>For \\(n=1\\): LHS=1, RHS=\\(\\frac{1(2)}{2}=1\\). True.</div>
      </div>
      <div class="step">
        <div class="step-title">Induction Hypothesis</div>
        <div>Assume \\(1+2+\\cdots+n=\\frac{n(n+1)}{2}\\).</div>
      </div>
      <div class="step">
        <div class="step-title">Induction Step</div>
        <div>
          Add \\((n+1)\\):<br/>
          \\(1+2+\\cdots+n+(n+1)=\\frac{n(n+1)}{2}+(n+1)\\)<br/>
          \\(=(n+1)(\\frac{n}{2}+1)=\\frac{(n+1)(n+2)}{2}\\).
        </div>
      </div>
      <div class="step">
        <div class="step-title">Conclusion</div>
        <div>True for all \\(n\\ge1\\).</div>
      </div>
    `;
  } else if(pick==="even_square"){
    html=`
      <div class="step">
        <div class="step-title">Claim</div>
        <div>If \\(n\\) is even, then \\(n^2\\) is even.</div>
      </div>
      <div class="step">
        <div class="step-title">Proof (Direct)</div>
        <div>
          If \\(n\\) is even, \\(n=2k\\) for some integer \\(k\\).<br/>
          Then \\(n^2=(2k)^2=4k^2=2(2k^2)\\), so divisible by 2.<br/>
          Therefore \\(n^2\\) is even.
        </div>
      </div>
    `;
  } else {
    html=`
      <div class="step">
        <div class="step-title">Claim</div>
        <div>\\(\\sqrt{2}\\) is irrational.</div>
      </div>
      <div class="step">
        <div class="step-title">Proof (Contradiction)</div>
        <div>
          Assume \\(\\sqrt2=\\frac{p}{q}\\) in lowest terms. Square: \\(2=\\frac{p^2}{q^2}\\Rightarrow p^2=2q^2\\).<br/>
          So \\(p^2\\) is even ⇒ \\(p\\) even ⇒ \\(p=2k\\). Then \\(4k^2=2q^2\\Rightarrow q^2=2k^2\\) ⇒ \\(q\\) even.<br/>
          Both even contradict “lowest terms”. Therefore \\(\\sqrt2\\) is irrational.
        </div>
      </div>
    `;
  }

  renderMath("p_out", html);
});



