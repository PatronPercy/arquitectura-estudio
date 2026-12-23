/* Cuentas de perf (tiempo, energía, potencia), ley de Amdahl del benchmark del laboratorio y lectura de scripts de Slurm. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {}; const m = AE.m = AE.m || {};

  /** «nombre; segundos; julios[; user]» por línea */
  m.perfLee = function (texto) {
    const out = [];
    String(texto).split('\n').forEach((l, k) => {
      if (!l.trim()) return;
      const a = l.split(';').map(x => x.trim()), num = x => Number(String(x).replace(/\s/g, '').replace(',', '.'));
      if (a.length < 3 || a.length > 4 || !a[0]) throw new Error(`Línea ${k + 1}: escribe «nombre; segundos; julios», y si quieres «; user».`);
      const t = num(a[1]), E = num(a[2]), user = a[3] ? num(a[3]) : null;
      if (!(t > 0) || !(E > 0) || (user !== null && !(user >= 0))) throw new Error(`Línea ${k + 1}: el tiempo y la energía tienen que ser mayores que cero.`);
      out.push({ nombre: a[0], t, E, user });
    });
    if (!out.length) throw new Error('Escribe al menos una configuración.');
    if (out.length > 12) throw new Error('Como máximo 12 configuraciones.');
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
  const seg = s => { const a = String(s).split(':').map(Number); if (!a.length || a.length > 3 || a.some(x => !Number.isInteger(x) || x < 0)) return NaN; return a.length === 3 ? a[0] * 3600 + a[1] * 60 + a[2] : a.length === 2 ? a[0] * 60 + a[1] : a[0] * 60; };
  const NOMBRES = { J: 'job-name', p: 'partition', N: 'nodes', n: 'ntasks', c: 'cpus-per-task', t: 'time', o: 'output', e: 'error' };
  const EXPLICA = { 'job-name': v => `El trabajo se llama «${v}» en la cola.`, partition: v => `Se envía a la partición «${v}».`, nodes: v => `Pide ${v} nodo(s).`, ntasks: v => `Define ${v} tarea(s), es decir, proceso(s).`, 'cpus-per-task': v => `Reserva ${v} CPU para cada tarea: es lo que pueden usar sus hilos.`, time: v => `Tiempo límite: ${v}. Si se supera, Slurm cancela el trabajo.`, output: v => `La salida estándar va a «${v}».`, error: v => `La salida de errores va a «${v}».` };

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
      else if ((q = s.match(/^#SBATCH\s+(?:--([\w-]+)(?:=|\s+)|-(\w)\s*)([^\s#]+)/))) {
        const clave = q[1] || NOMBRES[q[2]] || q[2], v = q[3];
        if (hayOrden) { tipo = 'ignorada'; explica = 'Va después de una orden: sbatch ya no la lee.'; }
        else { tipo = 'directiva'; dir[clave] = v; explica = EXPLICA[clave] ? EXPLICA[clave](v) : `Directiva «${clave}».`; }
      } else if (s.startsWith('#')) { tipo = 'comentario'; explica = 'Comentario.'; }
      else {
        hayOrden = true; const limpio = s.replace(/\s+#.*$/, '');
        if ((q = limpio.match(/^(?:export\s+)?(\w+)=(\S*)$/))) { vars[q[1]] = sustituye(q[2].replace(/^["']|["']$/g, '')); tipo = 'variable'; explica = q[1] === 'OMP_NUM_THREADS' ? `OpenMP usará ${vars[q[1]]} hilos.` : q[1] === 'OMP_SCHEDULE' ? 'Planificación que usan los bucles con schedule(runtime).' : `Guarda ${q[1]} = ${vars[q[1]]}.`; }
        else {
          const c = sustituye(limpio); ordenes.push({ texto: limpio, real: c, linea: k + 1 }); tipo = 'orden';
          explica = /^echo\b/.test(c) ? 'Escribe un texto en la salida.' : /^gcc\b/.test(c) ? `Compila${/-fopenmp/.test(c) ? ' con OpenMP' : ''}${/-lpthread/.test(c) ? ' con hilos POSIX' : ''}${(c.match(/-O\d/) || [])[0] ? `, optimización ${c.match(/-O\d/)[0]}` : ''}.` : /\bperf\b/.test(c) ? 'Ejecuta el programa midiéndolo con perf.' : 'Ejecuta una orden.';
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
    const lim = d.time ? seg(d.time) : null;
    if (conSlurm) {
      if (!d.partition) pon('nota', 'Sin --partition va a la partición por defecto, avignon.');
      if (!PART[part]) pon('mal', `La partición «${part}» no existe en el laboratorio: hay avignon, gpus y stan.`);
      if (![nodos, tareas, cpus].every(x => Number.isInteger(x) && x > 0)) pon('mal', 'nodes, ntasks y cpus-per-task tienen que ser enteros positivos.');
      else if (PART[part] && nodos > PART[part].nodos) pon('mal', `La partición ${part} tiene ${PART[part].nodos} nodo(s) y se piden ${nodos}: el trabajo no puede empezar.`);
      if (d.time && !Number.isFinite(lim)) pon('mal', `No entiendo el tiempo «${d.time}». Escribe HH:MM:SS.`);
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
    return { avisos: av, part, nodos, tareas, cpus, lim, hilos, donde, salida, errores, falla: av.some(a => a.nivel === 'mal') };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
