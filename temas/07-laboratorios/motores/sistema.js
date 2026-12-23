/* Cuentas de perf (tiempo, energía, potencia), ley de Amdahl del benchmark del laboratorio y lectura de scripts de Slurm. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {}; const m = AE.m = AE.m || {};

  /** Lee un número de perf o de una casilla. «1.152,5» vale 1152,5. «1.152» es ambiguo: se lee como 1152 y se avisa. */
  m.perfNum = function (s) {
    const x = String(s).replace(/\s/g, '');
    if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(x)) { const n = x.replace(/\./g, ''); return { x: Number(n), aviso: `«${x}» se ha leído como ${n}, con el punto de millares. Si era un decimal, escríbelo con coma: ${x.replace(/\./, ',')}.` }; }
    return { x: AE.num(x), aviso: null };
  };
  /** «nombre; segundos; julios[; user]» por línea. La lista lleva en «avisos» las cifras que se han tenido que interpretar */
  m.perfLee = function (texto) {
    const out = [], avisos = [];
    String(texto).split('\n').forEach((l, k) => {
      if (!l.trim()) return;
      const a = l.split(';').map(x => x.trim()), num = x => { const r = m.perfNum(x); if (r.aviso) avisos.push(`Línea ${k + 1}: ${r.aviso}`); return r.x; };
      if (a.length < 3 || a.length > 4 || !a[0]) throw new Error(`Línea ${k + 1}: escribe «nombre; segundos; julios», y si quieres «; user».`);
      const t = num(a[1]), E = num(a[2]), user = a[3] ? num(a[3]) : null;
      if (!(t > 0) || !(E > 0) || (user !== null && !(user >= 0))) throw new Error(`Línea ${k + 1}: el tiempo y la energía tienen que ser mayores que cero.`);
      out.push({ nombre: a[0], t, E, user });
    });
    if (!out.length) throw new Error('Escribe al menos una configuración.');
    if (out.length > 12) throw new Error('Como máximo 12 configuraciones.');
    out.avisos = avisos;
    return out;
  };
  /** Todo se compara con la primera fila. reposo: potencia del nodo parado (W) */
  m.perfCalcula = function (filas, reposo = 0) {
    const b = filas[0];
    return filas.map(f => ({ ...f, P: f.E / f.t, speedup: b.t / f.t, ahorro: b.E / f.E, extra: f.E - reposo * f.t, cpus: f.user === null || f.user === undefined ? null : f.user / f.t }));
  };
  /** Benchmark del laboratorio: fracción s secuencial y el resto repartido entre p hilos, sobre c núcleos */
  m.amdahlLab = function (T1, s, p, c = p) {
    const usan = Math.max(1, Math.min(p, c)), sec = T1 * s, par = T1 * (1 - s) / usan;
    return { sec, par, total: sec + par, speedup: T1 / (sec + par), user: T1 };
  };

  const PART = { avignon: { nodos: 8, t: 'avignon (cómputo CPU)' }, gpus: { nodos: 4, t: 'gpus (nodos con GPU)' }, stan: { nodos: 1, t: 'stan (nodo multinúcleo)' } };
  m.slurmParticiones = PART;
  /** Formatos de --time: «min», «min:s», «h:min:s», «días-h», «días-h:min» y «días-h:min:s». Devuelve segundos; 0 es «sin límite» */
  const seg = s => {
    let q = String(s).match(/^(\d+)-(\d+)(?::(\d+))?(?::(\d+))?$/);
    if (q) return q[1] * 86400 + q[2] * 3600 + (q[3] || 0) * 60 + Number(q[4] || 0);
    if (!/^\d+(:\d+){0,2}$/.test(s)) return NaN;
    const a = String(s).split(':').map(Number);
    return a.length === 3 ? a[0] * 3600 + a[1] * 60 + a[2] : a.length === 2 ? a[0] * 60 + a[1] : a[0] * 60;
  };
  const NOMBRES = { J: 'job-name', p: 'partition', N: 'nodes', n: 'ntasks', c: 'cpus-per-task', t: 'time', o: 'output', e: 'error' };
  const EXPLICA = { 'job-name': v => `El trabajo se llama «${v}» en la cola.`, partition: v => `Se envía a la partición «${v}».`, nodes: v => `Pide ${v} nodo(s).`, ntasks: v => `Define ${v} tarea(s), es decir, proceso(s).`, 'cpus-per-task': v => `Reserva ${v} CPU para cada tarea: es lo que pueden usar sus hilos.`, time: v => `Tiempo límite: ${v}. Si se supera, Slurm cancela el trabajo.`, output: v => `La salida estándar va a «${v}».`, error: v => `La salida de errores va a «${v}».` };

  /** Opciones de una línea #SBATCH: «--clave=valor», «--clave valor», «-c 4» o «-c4», una o varias */
  const OPCION = /(?<!\S)(?:--([\w-]+)(?:=|\s+)|-([A-Za-z])\s*)([^\s#-][^\s#]*)/g;
  const opciones = linea => [...linea.replace(/^\s*#SBATCH/, '').replace(/\s#.*$/, '').matchAll(OPCION)].map(q => ({ clave: q[1] || NOMBRES[q[2]] || q[2], valor: q[3] }));

  /** Cambia, añade o quita (valor vacío) una directiva sin tocar las demás de su línea */
  m.slurmPon = function (texto, clave, valor) {
    const ls = String(texto).split('\n'), v = String(valor).trim().replace(/\s+/g, '');
    let fin = ls.findIndex(l => l.trim() && !l.trim().startsWith('#')); if (fin < 0) fin = ls.length;
    const tiene = i => /^\s*#SBATCH\b/.test(ls[i]) && opciones(ls[i].trim()).some(o => o.clave === clave);
    const suyas = [...Array(fin).keys()].filter(tiene), ultima = suyas[suyas.length - 1];
    const cambia = (l, nuevo) => l.replace(OPCION, (q, larga, corta) => (larga || NOMBRES[corta] || corta) === clave ? nuevo : q).replace(/(\S)[ \t]{2,}/g, '$1 ').replace(/\s+$/, '');
    for (const i of suyas.slice().reverse()) {
      ls[i] = cambia(ls[i], v && i === ultima ? `--${clave}=${v}` : '');
      if (/^\s*#SBATCH$/.test(ls[i])) ls.splice(i, 1);
    }
    if (v && !suyas.length) { let j = 0; ls.slice(0, fin).forEach((l, k) => { if (/^\s*#(!|SBATCH)/.test(l)) j = k + 1; }); ls.splice(j, 0, `#SBATCH --${clave}=${v}`); }
    return ls.join('\n');
  };

  /** Lee el script y explica cada línea. Solo valen los #SBATCH anteriores a la primera orden, como hace sbatch. */
  m.slurmLee = function (texto) {
    const lineas = [], dir = {}, vars = {}, ordenes = []; let hayOrden = false;
    const todas = String(texto).replace(/\r/g, '').split('\n');
    if (todas.length > 80) throw new Error('Como máximo 80 líneas.');
    const shebang = /^#!/.test(todas[0] || '');
    const sustituye = s => s.replace(/\$\{?(\w+)\}?/g, (q, v) => v in vars ? vars[v] : q);
    todas.forEach((l, k) => {
      const s = l.trim(); let tipo = 'nada', explica = '';
      if (!s) return;
      let q;
      if (k === 0 && shebang) { tipo = 'interprete'; explica = 'Indica con qué intérprete se ejecuta el script.'; }
      else if (/^#SBATCH\b/.test(s)) {
        const ops = opciones(s);
        if (!ops.length) { tipo = 'comentario'; explica = 'No entiendo esta directiva.'; }
        else if (hayOrden) { tipo = 'ignorada'; explica = 'Va después de una orden: sbatch ya no la lee.'; }
        else { tipo = 'directiva'; for (const o of ops) dir[o.clave] = o.valor; explica = ops.map(o => EXPLICA[o.clave] ? EXPLICA[o.clave](o.valor) : `Directiva «${o.clave}».`).join(' '); }
      } else if (s.startsWith('#')) { tipo = 'comentario'; explica = 'Comentario.'; }
      else {
        hayOrden = true; const limpio = s.replace(/\s+#.*$/, '').replace(/^export\s+/, '');
        const asigna = []; let resto = limpio;
        while ((q = resto.match(/^([A-Za-z_]\w*)=("[^"]*"|'[^']*'|[^\s"']*)(\s+|$)/))) { asigna.push([q[1], sustituye(q[2].replace(/^["']|["']$/g, ''))]); resto = resto.slice(q[0].length); }
        const cuenta = ([n, v]) => n === 'OMP_NUM_THREADS' ? `OpenMP usará ${v} hilos.` : n === 'OMP_SCHEDULE' ? 'Planificación que usan los bucles con schedule(runtime).' : `Guarda ${n} = ${v}.`;
        if (!resto) { for (const [n, v] of asigna) vars[n] = v; tipo = 'variable'; explica = asigna.map(cuenta).join(' '); }
        else {
          const c = sustituye(resto), env = Object.fromEntries(asigna); ordenes.push({ texto: resto, real: c, env, linea: k + 1 }); tipo = 'orden';
          explica = (asigna.length ? `Solo para esta orden: ${asigna.map(cuenta).join(' ')} ` : '') + (/^echo\b/.test(c) ? 'Escribe un texto en la salida.' : /^gcc\b/.test(c) ? `Compila${/-fopenmp/.test(c) ? ' con OpenMP' : ''}${/-lpthread/.test(c) ? ' con hilos POSIX' : ''}${(c.match(/-O\d/) || [])[0] ? `, optimización ${c.match(/-O\d/)[0]}` : ''}.` : /\bperf\b/.test(c) ? 'Ejecuta el programa midiéndolo con perf.' : 'Ejecuta una orden.');
        }
      }
      lineas.push({ n: k + 1, texto: l, tipo, explica });
    });
    return { lineas, dir, vars, ordenes, shebang };
  };

  /** modo: 'sbatch' (se envía a la cola) | 'bash' (se ejecuta en la terminal del nodo de acceso).
   *  dur: segundos que tarda el programa. job: identificador que asigna Slurm. */
  m.slurmJuzga = function (s, { modo = 'sbatch', dur = 0, job = 1234 } = {}) {
    const d = s.dir, av = [], pon = (nivel, texto) => av.push({ nivel, texto });
    if (modo === 'sbatch' && !s.shebang) pon('mal', 'sbatch rechaza el script: la primera línea tiene que empezar por #!.');
    const conSlurm = modo === 'sbatch';
    const part = d.partition || 'avignon', nodos = Number(d.nodes || 1), tareas = Number(d.ntasks || 1), cpus = Number(d['cpus-per-task'] || 1);
    let lim = d.time ? seg(d.time) : null; const sinLimite = lim === 0; if (sinLimite) lim = null;
    if (conSlurm) {
      if (!d.partition) pon('nota', 'Sin --partition va a la partición por defecto, avignon.');
      if (!PART[part]) pon('mal', `La partición «${part}» no existe en el laboratorio: hay avignon, gpus y stan.`);
      if (![nodos, tareas, cpus].every(x => Number.isInteger(x) && x > 0)) pon('mal', 'nodes, ntasks y cpus-per-task tienen que ser enteros positivos.');
      else if (PART[part] && nodos > PART[part].nodos) pon('mal', `La partición ${part} tiene ${PART[part].nodos} nodo(s) y se piden ${nodos}: el trabajo no puede empezar.`);
      if (lim !== null && !Number.isFinite(lim)) pon('mal', `No entiendo el tiempo «${d.time}». Vale, por ejemplo, HH:MM:SS o D-HH:MM:SS.`);
      if (sinLimite) pon('nota', '--time=0 pide no tener límite. La partición puede imponer el suyo.');
      if (lim !== null && dur > lim) pon('mal', `El programa tarda ${dur} s y el límite son ${lim} s: Slurm lo cancela antes de acabar.`);
    } else {
      if (Object.keys(d).length) pon('ojo', 'Con bash, las líneas #SBATCH son simples comentarios: no reservan nada.');
    }
    // dónde y cómo se ejecuta cada orden de cómputo
    const computo = s.ordenes.filter(o => !/^(echo|gcc|g\+\+|mkdir|cd|lscpu|free|hostname|if|fi|then|else|exit|\[)\b/.test(o.real) && !/^\[/.test(o.real));
    let donde = conSlurm ? 'en el nodo reservado' : 'en el nodo de acceso';
    let hilos = Number(s.vars.OMP_NUM_THREADS || s.vars.NUM_HILOS || 0) || null;
    for (const o of computo) {
      const c = o.real, energia = /power\/energy/.test(c), salloc = /\bsalloc\b/.test(c), srun = /\bsrun\b/.test(c);
      if (!conSlurm) {
        if (salloc && srun) { donde = 'en un nodo reservado (salloc + srun)'; }
        else if (salloc) { donde = 'en el nodo de acceso'; pon('mal', 'salloc reserva un nodo, pero la orden que le das se ejecuta en el nodo de acceso. Falta srun delante del programa.'); }
        else if (srun) donde = 'en un nodo reservado (srun)';
        else pon('ojo', 'La orden se ejecuta en el nodo de acceso, que no está para cálculo.');
      }
      if (energia && conSlurm) pon('mal', 'En el laboratorio, sbatch no tiene permiso para leer la energía. Se lanza con bash y salloc o srun.');
      if (energia && !/\s-a(\s|$)/.test(c)) pon('ojo', 'La energía es de todo el procesador. Falta -a (medir todo el sistema).');
      if (o.env && o.env.OMP_NUM_THREADS) hilos = Number(o.env.OMP_NUM_THREADS) || hilos;
      const mm = c.match(/--cpus-per-task[= ](\d+)|(?:^|\s)-c\s+(\d+)/); if (mm && !conSlurm) donde += `, ${mm[1] || mm[2]} CPU`;
      if (!hilos) { const q = c.match(/benchmark\s+\S+\s+\S+\s+\S+\s+(\d+)/); if (q) hilos = Number(q[1]); }
    }
    if (!computo.length) pon('nota', 'El script no ejecuta ningún programa propio: solo órdenes de consulta.');
    if (conSlurm && hilos) {
      const hay = cpus * tareas;
      if (hilos > hay) pon('ojo', `Se crean ${hilos} hilos y se reservan ${hay} CPU${d['cpus-per-task'] ? '' : ' (sin --cpus-per-task, una por tarea)'}: pueden acabar compartiendo núcleo y el speedup se hunde.`);
      else if (hilos < hay) pon('nota', `Se reservan ${hay} CPU y solo hay ${hilos} hilos: sobran ${hay - hilos}.`);
    }
    const nombre = v => v.replace(/%j/g, String(job));
    const salida = !conSlurm ? 'la terminal' : d.output ? nombre(d.output) : `slurm-${job}.out`;
    const errores = !conSlurm ? 'la terminal' : d.error ? nombre(d.error) : salida;
    if (conSlurm) for (const r of [d.output, d.error]) if (r && /\//.test(r.replace(/^\.\//, ''))) { pon('nota', `La carpeta de «${r}» tiene que existir antes de enviar: Slurm no la crea.`); break; }
    return { avisos: av, part, nodos, tareas, cpus, lim, sinLimite, hilos, donde, salida, errores, falla: av.some(a => a.nivel === 'mal') };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
