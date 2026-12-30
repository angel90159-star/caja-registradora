// === CATÁLOGOS Y CONFIGURACIÓN ===
    const SECURITY_TOKEN = "sec_caja_90159_star_xyz";
    let ADMIN_SETTINGS_PIN = localStorage.getItem('caja_admin_settings_pin') || "072";
    const ADMIN_PIN = '02'; // Miguel — PIN de administrador
    const DEFAULT_OPERATORS = {
      "20": "Ingrid", "64": "Leticia", "02": "Miguel",
      "15": "Dita", "26": "Yoyis"
    };

    // Operadores se cargan desde localStorage (persistentes y editables)
    function getOperators() {
      let ops = null;
      try {
        ops = JSON.parse(localStorage.getItem('lc5_operators'));
      } catch (e) {}
      if (!ops || typeof ops !== 'object') {
        ops = { ...DEFAULT_OPERATORS };
        localStorage.setItem('lc5_operators', JSON.stringify(ops));
      }
      // Migración: Mabeli eliminada, código 15 transferido a Dita (código 86 retirado)
      if (ops["15"] === "Mabeli" || ops["86"] === "Dita" || !ops["15"]) {
        delete ops["86"];
        ops["15"] = "Dita";
        Object.keys(ops).forEach((k) => { if (ops[k] === "Mabeli") delete ops[k]; });
        localStorage.setItem('lc5_operators', JSON.stringify(ops));
      }
      return ops;
    }
    function saveOperators(ops) {
      localStorage.setItem('lc5_operators', JSON.stringify(ops));
    }
    // Alias global para compatibilidad
    let Operators = getOperators();

    const DEFAULT_THRESHOLDS = {
      1000: 0,
      500: 0,
      200: 3,
      100: 5,
      50: 5,
      20: 8,
      10: 10,
      5: 10,
      2: 10,
      1: 10,
      0.5: 5
    };

    function getLowStockThresholds() {
      if (!localStorage.getItem('lc5_low_stock_thresholds')) {
        localStorage.setItem('lc5_low_stock_thresholds', JSON.stringify(DEFAULT_THRESHOLDS));
      }
      return JSON.parse(localStorage.getItem('lc5_low_stock_thresholds'));
    }

    function saveLowStockThresholds(thresholds) {
      localStorage.setItem('lc5_low_stock_thresholds', JSON.stringify(thresholds));
    }

    const Denominations = {
      billetes: [1000, 500, 200, 100, 50, 20],
      monedas: [10, 5, 2, 1, 0.5]
    };

    const SERVICE_BAR_CONFIGS = {
      'yastas': {
        title: 'Total Operativo Yastas',
        desc: 'Efectivo en charola + Terminal Yastas',
        label1: 'Charola',
        label2: 'Terminal',
        label3: 'Total',
        gradient: ['from-indigo-600', 'to-purple-600']
      },
      'banorte': {
        title: 'Operativo Banorte',
        desc: 'Saldo de Terminal Electrónica Banorte',
        label1: 'Inicial',
        label2: 'Flujo',
        label3: 'Total',
        gradient: ['from-rose-600', 'to-red-500']
      },
      'meli': {
        title: 'Operativo Mercado Libre',
        desc: 'Control de Fondo Base y Estado de Reposición',
        label1: 'Terminal',
        label2: 'Fondo Base',
        label3: 'Estado',
        gradient: ['from-amber-500', 'to-yellow-500']
      },
      'bbva': {
        title: 'Operativo BBVA',
        desc: 'Retiro de Recurso de Caja a BBVA',
        label1: 'Inicial',
        label2: 'Retiros',
        label3: 'Total Retiros',
        gradient: ['from-blue-800', 'to-indigo-900']
      },
      'tconecta': {
        title: 'Operativo T-Conecta',
        desc: 'Flujo diario de T-Conecta',
        label1: 'Recarga Efectivo',
        label2: 'T-Conecta Recarga',
        label3: 'Total T-Conecta',
        gradient: ['from-sky-500', 'to-blue-500']
      },
      'transferencia': {
        title: 'Operativo Transferencia',
        desc: 'Flujo diario de Transferencia',
        label1: 'Inicial',
        label2: 'Flujo',
        label3: 'Total',
        gradient: ['from-emerald-600', 'to-teal-500']
      },
      'caja': {
        title: 'Operativo Bóveda',
        desc: 'Efectivo en Bóveda (Caja Fuerte)',
        label1: 'Ingreso Agregado',
        label2: 'Retiros',
        label3: 'Total Bóveda',
        gradient: ['from-slate-700', 'to-slate-800']
      },
      'capital': {
        title: 'Total Sistema Híbrido',
        desc: 'Capital en Efectivo + Capital en Terminal',
        label1: 'Efectivo',
        label2: 'Terminal',
        label3: 'Total',
        gradient: ['from-teal-600', 'to-emerald-600']
      },
      'cambio': {
        title: 'Cambio de Efectivo',
        desc: 'Registro de cambio y desglose de piezas en caja',
        label1: 'Entrada',
        label2: 'Salida',
        label3: 'Neto',
        gradient: ['from-orange-500', 'to-amber-500']
      },
      'vales': {
        title: 'Operativo Vales',
        desc: 'Vales recibidos en efectivo durante el día',
        label1: '',
        label2: '',
        label3: 'Total de Vales del Día',
        gradient: ['from-fuchsia-600', 'to-pink-600']
      }
    };

    // === ESTADOS CLAVE ===
    let sessionActive = false;
    let activeOperator = null;
    let currentOpType = 'ingreso'; // ingreso, salida
    let pinCallback = null;
    let bitacoraActiveTab = 'saldos';
    let bitacoraPerPage = '10';
    let bitacoraCurrentPage = 1;

    function setBitacoraPerPage(val) {
      bitacoraPerPage = val;
      if (typeof DB !== 'undefined') DB.set('bitacora_per_page', val);
      bitacoraCurrentPage = 1;
      cargarBitacora();
    }

    function cambiarPaginaBitacora(delta) {
      bitacoraCurrentPage += delta;
      cargarBitacora();
    }

    // === PERSISTENCIA LOCAL Y CACHÉ EN MEMORIA CON RESPALDO EN NUBE (SUPABASE) ===
    const SUPABASE_URL = 'https://kpddjyytabxuxdjqsjze.supabase.co';
    const SUPABASE_ANON_KEY = 'sb_publishable_XEdoOM-_8_fP9fwNOSfmUg_0VZjbbBO';
    let supabaseClient = null;

    try {
      if (window.supabase && typeof window.supabase.createClient === 'function') {
        supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        console.log("🟢 Supabase Client conectado exitosamente:", SUPABASE_URL);
      }
    } catch (err) {
      console.warn("⚠️ No se pudo inicializar el cliente de Supabase:", err);
    }

    // === INDICADOR DE SINCRONIZACIÓN PENDIENTE (avisa sin bloquear la operación) ===
    const pendingSyncKeys = new Set(JSON.parse(localStorage.getItem('lc5_pending_sync') || '[]'));

    function actualizarBadgeSincronizacion() {
      const badge = document.getElementById('sync-pendiente-badge');
      const countEl = document.getElementById('sync-pendiente-count');
      if (!badge || !countEl) return;
      const n = pendingSyncKeys.size;
      if (n > 0) {
        countEl.innerText = `${n} sin sincronizar`;
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    }

    function marcarPendienteSync(key) {
      pendingSyncKeys.add(key);
      localStorage.setItem('lc5_pending_sync', JSON.stringify([...pendingSyncKeys]));
      actualizarBadgeSincronizacion();
    }

    function marcarSincronizado(key) {
      if (pendingSyncKeys.delete(key)) {
        localStorage.setItem('lc5_pending_sync', JSON.stringify([...pendingSyncKeys]));
        actualizarBadgeSincronizacion();
        // Si se acaba de recuperar la sincronización de la bitácora, refrescar para quitar el triángulo de aviso
        if (key === 'logs' && typeof cargarBitacora === 'function') cargarBitacora();
      }
    }

    async function reintentarSincronizacionPendiente() {
      if (pendingSyncKeys.size === 0) return;
      const defaults = { balances: {}, inventory: {}, inventoryBoveda: {}, state: {}, cierre_reports: {}, logs: [] };
      const keys = [...pendingSyncKeys];
      for (const key of keys) {
        await syncToSupabase(key, DB.get(key, defaults[key] !== undefined ? defaults[key] : {}));
      }
    }

    // === SALDOS SIN SOBRESCRITURAS ENTRE EQUIPOS ===
    // Cada equipo recuerda la última fila de caja_balances que vio en la nube (balancesNube). Al guardar no sube su caché
    // completa: aplica sobre la fila fresca solo lo que cambió desde entonces, y la escritura solo se acepta si nadie
    // escribió en medio (mismo updated_at); si alguien lo hizo, se vuelve a leer y se reintenta. Así un equipo con saldos
    // viejos en memoria ya no puede regresar los ajustes o ganancias que guardó otro equipo.
    const COLUMNAS_SALDOS = {
      yastasEfectivo: 'yastas_efectivo', yastasTerminal: 'yastas_terminal', capitalTerminal: 'capital_terminal',
      capitalEfectivo: 'capital_efectivo', tconecta: 'tconecta', tconectaTerminal: 'tconecta_terminal', banamex: 'banamex',
      boveda: 'boveda', meli: 'meli', meliBase: 'meli_base', banorte: 'banorte', transferencia: 'transferencia', bbva: 'bbva',
      capital: 'capital', vales: 'vales', yastasGetnet: 'yastas_getnet'
    };
    // Listas que se unen (nunca se reemplazan): lo que agregó cada equipo se conserva.
    const LISTAS_UNIDAS = ['meliProcessedIds', 'meliComisionIds', 'meliComisionLogs', 'meliRendimientos', 'meliGbmIds'];
    let balancesNube = null, balancesNubeFecha = null;
    try {
      balancesNube = JSON.parse(localStorage.getItem('lc5_balances_nube') || 'null');
      balancesNubeFecha = localStorage.getItem('lc5_balances_nube_fecha') || null;
    } catch (e) {}
    let colaBalances = Promise.resolve();
    let balancesEnCola = 0, nubeCambioMientrasGuardaba = false;

    const r2Saldo = (n) => Math.round((parseFloat(n) || 0) * 100) / 100;
    const copiaJSON = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
    const mismoValor = (a, b) => JSON.stringify(a) === JSON.stringify(b);

    function balancesDesdeFila(fila) {
      const datos = fila.data || {};
      const r = { ...datos };
      Object.keys(COLUMNAS_SALDOS).forEach((k) => {
        r[k] = datos[k] !== undefined ? datos[k] : (parseFloat(fila[COLUMNAS_SALDOS[k]]) || 0);
      });
      return r;
    }

    function filaBalances(val, fecha) {
      const fila = { id: 'main', data: val, updated_at: fecha };
      Object.keys(COLUMNAS_SALDOS).forEach((k) => { fila[COLUMNAS_SALDOS[k]] = val[k] || 0; });
      return fila;
    }

    function fijarBalancesNube(b, fecha) {
      balancesNube = copiaJSON(b);
      balancesNubeFecha = fecha || null;
      try {
        localStorage.setItem('lc5_balances_nube', JSON.stringify(balancesNube));
        if (balancesNubeFecha) localStorage.setItem('lc5_balances_nube_fecha', balancesNubeFecha);
      } catch (e) {}
    }

    // Se modifica el mismo objeto de la caché para que quien ya lo tenga en mano vea los valores nuevos.
    function reemplazarCacheBalances(nuevo) {
      const cache = dbCache['balances'];
      if (cache && typeof cache === 'object' && cache !== nuevo) {
        Object.keys(cache).forEach((k) => { if (!(k in nuevo)) delete cache[k]; });
        Object.assign(cache, nuevo);
      } else {
        dbCache['balances'] = nuevo;
      }
      localStorage.setItem('lc5_balances', JSON.stringify(dbCache['balances']));
    }

    // Fusión de tres vías: a lo que hay en la nube se le suma solo lo que este equipo cambió desde la última vez que la vio.
    // Saldos: se suma la diferencia. Listas de Meli: se unen. Ganancias de Meli: si la nube ya tiene la misma ganancia,
    // no se suma otra vez. Lo demás: si este equipo lo cambió gana su valor; si no, el de la nube.
    function fusionarBalances(local, base, nube) {
      const r = copiaJSON(nube) || {};
      const llaves = new Set([...Object.keys(local || {}), ...Object.keys(base || {})]);
      llaves.forEach((k) => {
        if (k === 'meliGananciaMontos' || mismoValor(local[k], base[k])) return;
        if (COLUMNAS_SALDOS[k]) {
          r[k] = r2Saldo((parseFloat(nube[k]) || 0) + (parseFloat(local[k]) || 0) - (parseFloat(base[k]) || 0));
        } else if (LISTAS_UNIDAS.includes(k)) {
          const clave = (x) => (x && typeof x === 'object' ? JSON.stringify(x) : String(x));
          const antes = new Set((Array.isArray(base[k]) ? base[k] : []).map(clave));
          const lista = Array.isArray(nube[k]) ? [...nube[k]] : [];
          const ya = new Set(lista.map(clave));
          (Array.isArray(local[k]) ? local[k] : []).forEach((x) => {
            const c = clave(x);
            if (!antes.has(c) && !ya.has(c)) { lista.push(x); ya.add(c); }
          });
          r[k] = lista.slice(-200);
        } else if (local[k] === undefined) {
          delete r[k];
        } else {
          r[k] = copiaJSON(local[k]);
        }
      });

      const montosL = local.meliGananciaMontos || {}, montosB = base.meliGananciaMontos || {};
      const montos = { ...(nube.meliGananciaMontos || {}) };
      let correccion = 0;
      Object.keys(montosL).forEach((pid) => {
        if (montosL[pid] === montosB[pid]) return;
        const aporteLocal = meliGananciaPendiente(base, pid, montosL[pid]);
        const faltaEnNube = Math.max(0, meliGananciaPendiente(nube, pid, montosL[pid]));
        correccion += faltaEnNube - aporteLocal;
        if (faltaEnNube > 0 || montos[pid] === undefined) montos[pid] = montosL[pid];
      });
      // Rendimientos GBM (clave "id|monto"): si otro equipo ya sumó el mismo, se descuenta lo que este equipo sumó.
      const gbmBase = new Set((base.meliGbmIds || []).map(String)), gbmNube = new Set((nube.meliGbmIds || []).map(String));
      (local.meliGbmIds || []).map(String).forEach((clave) => {
        if (!gbmBase.has(clave) && gbmNube.has(clave)) correccion -= parseFloat(clave.split('|')[1]) || 0;
      });
      if (Object.keys(montos).length) {
        const procesados = new Set((r.meliProcessedIds || []).map(String));
        r.meliGananciaMontos = Object.fromEntries(Object.entries(montos).filter(([pid]) => procesados.has(String(pid))));
      }
      correccion = r2Saldo(correccion);
      if (correccion) {
        r.meli = r2Saldo((r.meli || 0) + correccion);
        r.meliBase = r2Saldo((r.meliBase || 0) + correccion);
      }
      return r;
    }

    // Fila nueva de la nube (carga inicial, tiempo real o relectura): la caché toma la nube, conservando encima lo que
    // este equipo cambió y aún no sube. Mientras se guarda, se deja para después (la escritura ya trae lo más nuevo).
    function aplicarBalancesDeNube(fila, conservarLocal = true) {
      if (balancesEnCola > 0) { nubeCambioMientrasGuardaba = true; return false; }
      if (balancesNubeFecha && fila.updated_at && new Date(fila.updated_at) < new Date(balancesNubeFecha)) return false;
      const nube = balancesDesdeFila(fila);
      const local = DB.get('balances', {}) || {};
      const nuevo = conservarLocal && balancesNube ? fusionarBalances(local, balancesNube, nube) : { ...local, ...nube };
      reemplazarCacheBalances(nuevo);
      fijarBalancesNube(nube, fila.updated_at);
      return true;
    }

    async function guardarBalancesEnNube(val) {
      const enviado = copiaJSON(val);
      const base = balancesNube ? copiaJSON(balancesNube) : null;
      for (let intento = 1; intento <= 5; intento++) {
        const { data: fila, error } = await supabaseClient.from('caja_balances').select('*').eq('id', 'main').maybeSingle();
        if (error) throw error;
        const final = fila && base ? fusionarBalances(enviado, base, balancesDesdeFila(fila)) : enviado;
        const fecha = new Date().toISOString();
        let consulta;
        if (fila) {
          consulta = supabaseClient.from('caja_balances').update(filaBalances(final, fecha)).eq('id', 'main');
          consulta = fila.updated_at ? consulta.eq('updated_at', fila.updated_at) : consulta.is('updated_at', null);
        } else {
          consulta = supabaseClient.from('caja_balances').insert(filaBalances(final, fecha));
        }
        const { data: escritas, error: errorEscritura } = await consulta.select('id');
        if (errorEscritura) {
          if (!fila && intento < 5) continue; // otro equipo creó la fila al mismo tiempo
          throw errorEscritura;
        }
        if (!escritas || !escritas.length) continue; // otro equipo escribió en medio: releer y volver a fusionar
        fijarBalancesNube(final, fecha);
        // La caché recibe lo de otros equipos y conserva lo que este equipo cambió mientras se guardaba.
        reemplazarCacheBalances(fusionarBalances(DB.get('balances', {}) || {}, enviado, final));
        return;
      }
      throw new Error('caja_balances cambió en otro equipo en cada intento');
    }

    async function refrescarBalancesDesdeNube() {
      if (!supabaseClient || !navigator.onLine) return;
      try {
        const { data: fila, error } = await supabaseClient.from('caja_balances').select('*').eq('id', 'main').maybeSingle();
        if (error || !fila) return;
        if (aplicarBalancesDeNube(fila) && !isUserTyping() && typeof cargarSaldosDigitales === 'function') cargarSaldosDigitales();
        if (pendingSyncKeys.has('balances')) syncToSupabase('balances', DB.get('balances', {}));
      } catch (e) {
        console.warn('[Supabase Sync] Relectura de saldos:', e.message || e);
      }
    }

    // === PIEZAS (CHAROLA Y BÓVEDA) SIN SOBRESCRITURAS ENTRE EQUIPOS ===
    // Antes cada equipo subía su lista completa de piezas y el último en guardar ganaba: si no se había enterado de una
    // salida hecha en otro equipo, la regresaba (16-nov-2026: una salida BBVA de $53,000 reapareció en la charola).
    // Ahora cada equipo recuerda las últimas piezas que vio en la nube (piezasNube) y solo sube la diferencia. Cada
    // denominación se escribe solo si en la nube sigue igual a lo que se leyó; si otro equipo la cambió en medio, se
    // vuelve a leer y se aplica la diferencia sobre el valor nuevo.
    const DENOMS_PIEZAS = ['1000', '500', '200', '100', '50', '20', '10', '5', '2', '1', '0.5'];
    const TABLA_PIEZAS = { inventory: 'caja_inventory', inventoryBoveda: 'caja_inventory_boveda' };
    const piezasNube = {}, colaPiezas = {}, piezasEnCola = {}, piezasCambioMientrasGuardaba = {};
    Object.keys(TABLA_PIEZAS).forEach((k) => {
      try { piezasNube[k] = JSON.parse(localStorage.getItem(`lc5_${k}_nube`) || 'null'); } catch (e) { piezasNube[k] = null; }
      colaPiezas[k] = Promise.resolve(); piezasEnCola[k] = 0; piezasCambioMientrasGuardaba[k] = false;
    });
    const nPieza = (v) => parseInt(v) || 0;

    function fijarPiezasNube(key, mapa) {
      piezasNube[key] = {};
      DENOMS_PIEZAS.forEach((d) => { piezasNube[key][d] = nPieza(mapa && mapa[d]); });
      try { localStorage.setItem(`lc5_${key}_nube`, JSON.stringify(piezasNube[key])); } catch (e) {}
    }

    // Apertura y cierre fijan la charola a un conteo físico: ahí se escribe el valor exacto, no una diferencia.
    function marcarPiezasAbsolutas(key) {
      try { localStorage.setItem(`lc5_${key}_absoluto`, '1'); } catch (e) {}
    }

    // Se modifica el mismo objeto de la caché para que quien ya lo tenga en mano vea los valores nuevos.
    function reemplazarCachePiezas(key, nuevo) {
      const cache = dbCache[key];
      if (cache && typeof cache === 'object' && cache !== nuevo) Object.assign(cache, nuevo);
      else dbCache[key] = nuevo;
      localStorage.setItem('lc5_' + key, JSON.stringify(dbCache[key]));
    }

    // Piezas nuevas de la nube (carga inicial o tiempo real): la caché toma la nube y conserva encima lo que este
    // equipo cambió y aún no sube. Mientras se guarda se deja para después (la escritura ya trae lo más nuevo).
    function aplicarPiezasDeNube(key, filas, conservarLocal = true) {
      if (piezasEnCola[key] > 0) { piezasCambioMientrasGuardaba[key] = true; return false; }
      const local = DB.get(key, {}) || {};
      const base = piezasNube[key];
      const nuevo = { ...local };
      const nubeActual = { ...(base || {}) };
      filas.forEach((row) => {
        const d = String(row.denom);
        const enNube = nPieza(row.count);
        const pendiente = conservarLocal && base ? nPieza(local[d]) - nPieza(base[d]) : 0;
        nuevo[d] = enNube + pendiente;
        nubeActual[d] = enNube;
      });
      reemplazarCachePiezas(key, nuevo);
      fijarPiezasNube(key, nubeActual);
      return true;
    }

    async function leerPiezasNube(key) {
      const { data, error } = await supabaseClient.from(TABLA_PIEZAS[key]).select('denom,count');
      if (error) throw error;
      const mapa = {};
      (data || []).forEach((r) => { mapa[String(r.denom)] = { count: nPieza(r.count), existe: true }; });
      return mapa;
    }

    async function guardarPiezasEnNube(key, val) {
      const tabla = TABLA_PIEZAS[key];
      const enviado = {};
      DENOMS_PIEZAS.forEach((d) => { enviado[d] = nPieza(val && val[d]); });
      let absoluto = false;
      try { absoluto = localStorage.getItem(`lc5_${key}_absoluto`) === '1'; } catch (e) {}
      const base = piezasNube[key];
      if (!base) absoluto = true; // primera vez en este equipo: no hay contra qué calcular la diferencia
      // Lo que falta por aplicar en cada denominación (en modo absoluto, el valor destino).
      const pendientes = {};
      DENOMS_PIEZAS.forEach((d) => {
        if (absoluto) pendientes[d] = { destino: enviado[d] };
        else if (enviado[d] !== nPieza(base[d])) pendientes[d] = { delta: enviado[d] - nPieza(base[d]) };
      });
      const nubeFinal = { ...(base || {}) };
      for (let intento = 1; intento <= 6 && Object.keys(pendientes).length; intento++) {
        const nube = await leerPiezasNube(key);
        DENOMS_PIEZAS.forEach((d) => { if (nube[d]) nubeFinal[d] = nube[d].count; });
        for (const d of Object.keys(pendientes)) {
          const actual = nube[d] ? nube[d].count : 0;
          const nuevo = pendientes[d].destino !== undefined ? pendientes[d].destino : actual + pendientes[d].delta;
          if (nube[d] && nuevo === actual) { delete pendientes[d]; continue; }
          const fecha = new Date().toISOString();
          let res;
          if (nube[d]) {
            res = await supabaseClient.from(tabla).update({ count: nuevo, updated_at: fecha }).eq('denom', d).eq('count', actual).select('denom');
          } else {
            res = await supabaseClient.from(tabla).insert({ denom: d, count: nuevo, updated_at: fecha }).select('denom');
            if (res.error && intento < 6) continue; // otro equipo creó la fila al mismo tiempo: releer
          }
          if (res.error) throw res.error;
          if (res.data && res.data.length) { nubeFinal[d] = nuevo; delete pendientes[d]; }
          // Sin filas = otro equipo cambió esta denominación en medio: se relee en la siguiente vuelta.
        }
      }
      if (Object.keys(pendientes).length) throw new Error(`${tabla} cambió en otro equipo en cada intento`);
      try { localStorage.removeItem(`lc5_${key}_absoluto`); } catch (e) {}
      // La caché toma lo de otros equipos y conserva lo que este equipo cambió mientras se guardaba.
      const local = DB.get(key, {}) || {};
      const cache = {};
      DENOMS_PIEZAS.forEach((d) => { cache[d] = nPieza(nubeFinal[d]) + nPieza(local[d]) - enviado[d]; });
      fijarPiezasNube(key, nubeFinal);
      reemplazarCachePiezas(key, cache);
    }

    async function refrescarPiezasDesdeNube(key) {
      if (!supabaseClient) return;
      try {
        const { data, error } = await supabaseClient.from(TABLA_PIEZAS[key]).select('denom,count');
        if (error || !data) return;
        aplicarPiezasDeNube(key, data);
        if (pendingSyncKeys.has(key)) syncToSupabase(key, DB.get(key, {}));
      } catch (e) {
        console.warn('[Supabase Sync] Relectura de piezas:', e.message || e);
      }
    }

    // Bitácora: registros que ya se están enviando (evita mandarlos dos veces si se guarda otro mientras tanto).
    const logsEnVuelo = new WeakSet();

    async function syncToSupabase(key, val) {
      if (!supabaseClient) return;
      try {
        if (key === 'balances') {
          balancesEnCola++;
          try {
            await (colaBalances = colaBalances.catch(() => {}).then(() => guardarBalancesEnNube(val)));
          } finally {
            if (--balancesEnCola === 0 && nubeCambioMientrasGuardaba) {
              nubeCambioMientrasGuardaba = false;
              refrescarBalancesDesdeNube();
            }
          }
        } else if (TABLA_PIEZAS[key]) {
          piezasEnCola[key]++;
          try {
            // Se guarda lo que haya en la caché al momento de escribir (las llamadas en fila no repiten diferencias).
            await (colaPiezas[key] = colaPiezas[key].catch(() => {}).then(() => guardarPiezasEnNube(key, DB.get(key, val || {}))));
          } finally {
            if (--piezasEnCola[key] === 0 && piezasCambioMientrasGuardaba[key]) {
              piezasCambioMientrasGuardaba[key] = false;
              refrescarPiezasDesdeNube(key);
            }
          }
        } else if (key === 'logs' && Array.isArray(val) && val.length > 0) {
          const unsyncedLogs = val.filter(l => l && !l._synced && !logsEnVuelo.has(l));
          if (unsyncedLogs.length > 0) {
            unsyncedLogs.forEach(l => logsEnVuelo.add(l));
            const rowsToInsert = unsyncedLogs.map(l => ({
              timestamp: l.timestamp || new Date().toISOString(),
              type: l.type || 'OPERACION',
              category: l.category || 'GENERAL',
              amount: parseFloat(l.amount) || 0,
              operator: l.operator || 'ADMIN',
              details: l.details || '',
              pieces: l.pieces || null,
              extra_data: l.redepExtraData || l.extraData || null
            }));
            // supabase-js no lanza excepción cuando la nube rechaza el insert: devuelve { error }. Antes no se revisaba
            // y el registro se marcaba como enviado aunque no hubiera llegado (16-nov-2026: depósito de $2,019 perdido).
            let errorLogs = null;
            try {
              const { error } = await supabaseClient.from('caja_logs').insert(rowsToInsert);
              errorLogs = error;
            } catch (e) {
              errorLogs = e;
            } finally {
              unsyncedLogs.forEach(l => logsEnVuelo.delete(l));
            }
            if (errorLogs) throw errorLogs;
            // Marcar sincronizado SOLO tras confirmar el envío; si falla, quedan pendientes para el reintento.
            unsyncedLogs.forEach(l => { l._synced = true; });
            try { localStorage.setItem('lc5_logs', JSON.stringify(DB.get('logs', []))); } catch (e) {}
          }
        } else if (key === 'cierre_reports' && typeof val === 'object') {
          const reportKeys = Object.keys(val);
          if (reportKeys.length > 0) {
            const lastKey = reportKeys[reportKeys.length - 1];
            const report = val[lastKey];
            if (report && !report._synced) {
              const { error: errorReporte } = await supabaseClient.from('cierre_reports').insert([{
                date_str: report.date || report.dateStr || lastKey,
                timestamp: report.timestamp || new Date().toISOString(),
                operator: report.operator || 'ADMIN',
                total_esperado: parseFloat(report.expectedTotal || (report.expectedCajon + (report.expectedBoveda || 0))) || 0,
                total_contado: parseFloat(report.totalContado) || 0,
                diferencia: parseFloat(report.diffTotal) || 0,
                status: (report.diffTotal || 0) === 0 ? 'CUADRADO' : ((report.diffTotal || 0) > 0 ? 'SOBRANTE' : 'FALTANTE'),
                counted_inventory: report.countedInventory || {},
                snapshot_balances: report.balances || {},
                report_json: report
              }]);
              if (errorReporte) throw errorReporte;
              report._synced = true;
            }
          }
        } else if (key === 'state' && typeof val === 'object') {
          const { error: errorEstado } = await supabaseClient.from('caja_state').upsert({
            id: 'main',
            session_active: !!val.session_active,
            opened_date: val.opened_date || null,
            opened_time: val.opened_time || null,
            operator: val.operator || null,
            precarga_completada: !!val.precarga_completada,
            precarga_data: val.precarga_data || null,
            updated_at: new Date().toISOString()
          });
          if (errorEstado) throw errorEstado;
        }
        marcarSincronizado(key);
      } catch (e) {
        console.warn(`[Supabase Sync] Notificación (${key}):`, e.message || e);
        marcarPendienteSync(key);
      }
    }

    async function fetchInitialFromSupabase() {
      if (!supabaseClient) return;
      setTimeout(() => { try { enviarPinFallidosPendientes(); } catch (e) {} }, 5000); // reintenta intentos de PIN que no alcanzaron a subir
      try {
        // Descargar estado, saldos e inventarios en paralelo para nunca pintar localStorage obsoleto en pantalla
        const [
          { data: stData },
          { data: balData },
          { data: invData },
          { data: bovedaData }
        ] = await Promise.all([
          supabaseClient.from('caja_state').select('*').eq('id', 'main').maybeSingle(),
          supabaseClient.from('caja_balances').select('*').eq('id', 'main').maybeSingle(),
          supabaseClient.from('caja_inventory').select('*'),
          supabaseClient.from('caja_inventory_boveda').select('*')
        ]);

        // 1. Actualizar balances en caché antes de refrescar la interfaz (solo se conserva lo local si quedó sin subir)
        if (balData) aplicarBalancesDeNube(balData, pendingSyncKeys.has('balances'));

        // 2. Actualizar inventario de piezas en charola
        // (solo se conserva lo local encima si quedó sin subir; si no, manda la nube)
        if (invData && invData.length > 0) aplicarPiezasDeNube('inventory', invData, pendingSyncKeys.has('inventory'));

        // 3. Actualizar inventario de piezas en bóveda
        if (bovedaData && bovedaData.length > 0) aplicarPiezasDeNube('inventoryBoveda', bovedaData, pendingSyncKeys.has('inventoryBoveda'));

        // 4. Actualizar estado remoto de caja y pintar pantallas ya con los saldos reales listos
        if (stData) {
          const remoteActive = !!stData.session_active;
          const remoteState = {
            session_active: remoteActive,
            opened_date: stData.opened_date,
            opened_time: stData.opened_time,
            operator: stData.operator,
            precarga_completada: !!stData.precarga_completada,
            precarga_data: stData.precarga_data || null
          };
          dbCache['state'] = remoteState;
          localStorage.setItem('lc5_state', JSON.stringify(remoteState));
          sessionActive = remoteActive;
          activeOperator = remoteState.operator;
          if (typeof refrescarPantallas === 'function') {
            refrescarPantallas();
          }
          if (typeof evaluarGatekeeper === 'function') {
            evaluarGatekeeper();
          }
          if (!sessionActive && typeof mostrarVista === 'function') {
            mostrarVista('apertura');
          }
        } else if (balData && typeof cargarSaldosDigitales === 'function') {
          cargarSaldosDigitales();
        }

        // Cargar reportes de cierre desde Supabase
        try {
          const { data: repData } = await supabaseClient.from('cierre_reports').select('*').order('timestamp', { ascending: false });
          if (repData && repData.length > 0) {
            const reports = DB.get('cierre_reports', {});
            repData.forEach(row => {
              const key = row.date_str;
              if (key) {
                reports[key] = row.report_json || {
                  folio: `CR-${key}`,
                  date: key,
                  time: row.timestamp ? new Date(row.timestamp).toLocaleTimeString() : '',
                  operator: row.operator || 'ADMIN',
                  totalContado: parseFloat(row.total_contado) || 0,
                  expectedCajon: parseFloat(row.total_esperado) || 0,
                  diffTotal: parseFloat(row.diferencia) || 0,
                  countedInventory: row.counted_inventory || {},
                  balances: row.snapshot_balances || {}
                };
              }
            });
            dbCache['cierre_reports'] = reports;
            localStorage.setItem('lc5_cierre_reports', JSON.stringify(reports));
          }
        } catch (errRep) {
          console.warn('[Supabase Fetch] cierre_reports:', errRep);
        }

        // Cargar bitácora desde Supabase (obteniendo los 1,000 registros más recientes y reordenándolos cronológicamente)
        let { data: logsData } = await supabaseClient.from('caja_logs').select('*').order('timestamp', { ascending: false }).limit(1000);
        logsData = (logsData || []).reverse();

        // Helper ultra-robusto para convertir fecha ("2026-07-22") y hora ("8:20:00 a.m.") a objeto Date e ISO
        function parseLocalDateAndTime(dateStr, timeStr) {
          if (!dateStr) return null;
          const partsDate = dateStr.split('-').map(Number);
          if (partsDate.length !== 3) return null;
          const year = partsDate[0];
          const month = partsDate[1];
          const day = partsDate[2];

          let hours = 12, minutes = 0, seconds = 0;
          if (timeStr) {
            const isPM = /p\.?\s*m\.?/i.test(timeStr);
            const isAM = /a\.?\s*m\.?/i.test(timeStr);
            const cleanTime = timeStr.replace(/[^\d:]/g, '');
            const timeParts = cleanTime.split(':').map(Number);
            if (timeParts.length >= 2) {
              hours = timeParts[0] || 0;
              minutes = timeParts[1] || 0;
              seconds = timeParts[2] || 0;
              if (isPM && hours < 12) hours += 12;
              if (isAM && hours === 12) hours = 0;
            }
          }
          const dt = new Date(year, month - 1, day, hours, minutes, seconds);
          return isNaN(dt.getTime()) ? null : dt;
        }

        function deriveIsoTimestamp(l) {
          if (l.timestamp && !l.timestamp.startsWith('2026-07-24T15:06')) return l.timestamp;
          const dt = parseLocalDateAndTime(l.date, l.time);
          if (dt) return dt.toISOString();
          if (l.id && typeof l.id === 'number' && l.id > 1600000000000) {
            return new Date(l.id).toISOString();
          }
          return l.timestamp || new Date().toISOString();
        }

        // Obtener todos los logs locales originales para emparejar tiempos y fechas exactas por contenido
        const localLogs = DB.get('logs', []) || [];
        const historicalObj = DB.get('historical_logs_by_date', {}) || {};
        const allLocalLogs = [...localLogs];
        Object.values(historicalObj).forEach(arr => {
          if (Array.isArray(arr)) allLocalLogs.push(...arr);
        });

        // Mapa por ID único (UUID real de Supabase) — coincidencia inequívoca, sin riesgo de cruce
        const localLogsByIdMap = new Map();
        // Mapa de respaldo por contenido (monto, categoría, operador) — solo se usa si no hay ID disponible
        const localLogsByContentMap = new Map();
        allLocalLogs.forEach(l => {
          if (!l) return;
          if (l.id) {
            localLogsByIdMap.set(String(l.id), l);
          }
          if (l.amount !== undefined && l.category) {
            const key = `${parseFloat(l.amount) || 0}_${l.category}_${l.operator || ''}`;
            if (!localLogsByContentMap.has(key)) localLogsByContentMap.set(key, []);
            localLogsByContentMap.get(key).push(l);
          }
        });

        if (logsData && logsData.length > 0) {
          const historical = {};
          
          const formattedLogs = logsData.map((l, index) => {
            let tsStr = l.timestamp ? String(l.timestamp).replace(' ', 'T') : '';
            let d = tsStr ? new Date(tsStr) : new Date();
            if (isNaN(d.getTime())) d = new Date();

            let dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            let timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            let idVal = l.id || (d.getTime() + index);

            // Solo recuperar fecha/hora por coincidencia local si el timestamp remoto es inválido o pertenece
            // al lote histórico corrupto del 2026-07-24T15:06 (varios registros con el mismo timestamp).
            // Con timestamp remoto normal, la fecha/hora ya calculada arriba es la fuente correcta y NO se sobreescribe
            // (antes se sobreescribía siempre, cruzando fechas entre operaciones con mismo monto+categoría+operador).
            const timestampSospechoso = !tsStr || isNaN(new Date(tsStr).getTime()) || tsStr.startsWith('2026-07-24T15:06');
            let correctedTimestamp = l.timestamp;
            let localMatch = null;
            if (timestampSospechoso) {
              // Prioridad 1: coincidencia exacta e inequívoca por ID único (UUID) — nunca se confunde entre registros
              const idMatch = l.id ? localLogsByIdMap.get(String(l.id)) : null;
              if (idMatch) {
                localMatch = idMatch;
              } else {
                // Prioridad 2 (respaldo): coincidencia por contenido, solo si no hubo match por ID
                const matchKey = `${parseFloat(l.amount) || 0}_${l.category}_${l.operator || ''}`;
                const contentMatches = localLogsByContentMap.get(matchKey);
                if (contentMatches && contentMatches.length > 0) {
                  localMatch = contentMatches.shift();
                }
              }
            }
            if (localMatch) {
              if (localMatch.date) dateStr = localMatch.date;
              if (localMatch.time) timeStr = localMatch.time;
              if (localMatch.id) idVal = localMatch.id;
              // Corregir también el timestamp usado para ORDENAR, no solo la fecha/hora que se muestra
              // (si no se corrige aquí, el registro se sigue ordenando con el timestamp viejo/corrupto).
              if (localMatch.timestamp && !String(localMatch.timestamp).startsWith('2026-07-24T15:06')) {
                correctedTimestamp = localMatch.timestamp;
              } else {
                const recoveredDt = parseLocalDateAndTime(dateStr, timeStr);
                if (recoveredDt) correctedTimestamp = recoveredDt.toISOString();
              }
            }

            const logObj = {
              id: idVal,
              date: dateStr,
              time: timeStr,
              timestamp: correctedTimestamp,
              type: l.type || 'OPERACION',
              category: l.category || 'GENERAL',
              amount: parseFloat(l.amount) || 0,
              operator: l.operator || 'ADMIN',
              details: l.details || '',
              pieces: l.pieces || null,
              extraData: l.extra_data || null,
              redepExtraData: l.extra_data || null,
              _synced: true
            };

            if (!historical[dateStr]) historical[dateStr] = [];
            if (!historical[dateStr].some(h => (h.id && h.id === logObj.id) || (h.timestamp === l.timestamp && h.amount === logObj.amount && h.category === logObj.category && h.time === logObj.time))) {
              historical[dateStr].push(logObj);
            }

            return logObj;
          });

          // Filtrar logs de la sesión activa únicamente si la sesión está ABIERTA
          const now = new Date();
          const todayDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
          const currentSt = DB.get('state', {});
          
          let activeLogs = [];
          if (currentSt.session_active) {
            const activeOpenedDate = currentSt.opened_date || todayDateStr;
            const todayLogs = formattedLogs.filter(l => l.date === activeOpenedDate);
            
            // Aislar únicamente los movimientos del turno activo a partir de la última Apertura
            const lastAperturaIndex = todayLogs.map(l => l.category).lastIndexOf('Apertura');
            if (lastAperturaIndex !== -1) {
              activeLogs = todayLogs.slice(lastAperturaIndex).reverse();
            } else {
              activeLogs = todayLogs.reverse();
            }
          }
          
          dbCache['logs'] = activeLogs;
          localStorage.setItem('lc5_logs', JSON.stringify(activeLogs));

          dbCache['historical_logs_by_date'] = historical;
          localStorage.setItem('lc5_historical_logs_by_date', JSON.stringify(historical));

          if (typeof cargarBitacora === 'function') cargarBitacora();
        }

        // Recalcular Cierre de Turno únicamente si la subvista de cierre está activa
        const cierreView = document.getElementById('dash-cierre-view');
        if (cierreView && !cierreView.classList.contains('hidden') && typeof calcularTotalCierre === 'function') {
          calcularTotalCierre();
        }
        if (typeof refrescarPantallas === 'function') refrescarPantallas();
      } catch (err) {
        console.warn("[Supabase Initial Fetch] Notificación:", err.message || err);
      }
    }

    function isUserTyping() {
      const activeEl = document.activeElement;
      return activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable);
    }

    // Si el canal de tiempo real se cae (error, tiempo agotado o cierre) se vuelve a abrir solo, y al reconectar se
    // releen los saldos para recuperar lo que otros equipos guardaron mientras no hubo conexión.
    let canalRealtime = null, reconexionRealtime = null;

    function programarReconexionRealtime() {
      if (reconexionRealtime) return;
      reconexionRealtime = setTimeout(() => { reconexionRealtime = null; suscribirseARealtimeSupabase(); }, 5000);
    }

    async function suscribirseARealtimeSupabase() {
      if (!supabaseClient) return;
      try {
        if (canalRealtime) {
          const viejo = canalRealtime;
          canalRealtime = null;
          await supabaseClient.removeChannel(viejo);
        }
        const canal = supabaseClient.channel('caja_realtime_channel');
        canalRealtime = canal;
        canal
          .on('postgres_changes', { event: '*', schema: 'public', table: 'caja_state' }, payload => {
            if (payload.new && payload.new.id === 'main') {
              const remoteActive = !!payload.new.session_active;
              const remoteState = {
                session_active: remoteActive,
                opened_date: payload.new.opened_date,
                opened_time: payload.new.opened_time,
                operator: payload.new.operator,
                precarga_completada: !!payload.new.precarga_completada,
                precarga_data: payload.new.precarga_data || null
              };
              dbCache['state'] = remoteState;
              localStorage.setItem('lc5_state', JSON.stringify(remoteState));
              sessionActive = remoteActive;
              activeOperator = remoteState.operator;

              // Si hay un turno activo en la nube, asegurar que la app no se bloquee ni cierre sesión en dispositivos conectados
              if (sessionActive) {
                sessionStorage.setItem('caja_app_unlocked', 'true');
                const lockScreen = document.getElementById('pantalla-bloqueo-global');
                const appWrapper = document.getElementById('app-wrapper');
                if (lockScreen) lockScreen.classList.add('hidden');
                if (appWrapper) appWrapper.classList.remove('hidden');
              }

              if (!isUserTyping() && typeof refrescarPantallas === 'function') {
                refrescarPantallas();
              }
            }
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'caja_balances' }, payload => {
            if (payload.new && payload.new.id === 'main' && aplicarBalancesDeNube(payload.new)) {
              if (!isUserTyping() && typeof cargarSaldosDigitales === 'function') {
                cargarSaldosDigitales();
              }
            }
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'caja_inventory' }, payload => {
            if (payload.new && payload.new.denom) aplicarPiezasDeNube('inventory', [payload.new]);
          })
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'caja_logs' }, payload => {
            if (payload.new) {
              const logs = DB.get('logs', []);
              if (!logs.some(l => l.timestamp === payload.new.timestamp && l.amount === payload.new.amount && l.category === payload.new.category)) {
                const d = payload.new.timestamp ? new Date(payload.new.timestamp) : new Date();
                const year = d.getFullYear();
                const month = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                const dateStr = `${year}-${month}-${day}`;
                const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

                const formattedLog = {
                  id: payload.new.id || d.getTime(),
                  date: dateStr,
                  time: timeStr,
                  timestamp: payload.new.timestamp,
                  type: payload.new.type || 'OPERACION',
                  category: payload.new.category || 'GENERAL',
                  amount: parseFloat(payload.new.amount) || 0,
                  operator: payload.new.operator || 'ADMIN',
                  details: payload.new.details || '',
                  pieces: payload.new.pieces || null,
                  extraData: payload.new.extra_data || null,
                  redepExtraData: payload.new.extra_data || null,
                  _synced: true
                };

                logs.unshift(formattedLog);
                dbCache['logs'] = logs;
                localStorage.setItem('lc5_logs', JSON.stringify(logs));

                const historical = DB.get('historical_logs_by_date', {});
                if (!historical[dateStr]) historical[dateStr] = [];
                if (!historical[dateStr].some(h => h.timestamp === payload.new.timestamp && h.amount === formattedLog.amount && h.category === formattedLog.category)) {
                  historical[dateStr].unshift(formattedLog);
                }
                dbCache['historical_logs_by_date'] = historical;
                localStorage.setItem('lc5_historical_logs_by_date', JSON.stringify(historical));

                if (!isUserTyping() && typeof cargarBitacora === 'function') cargarBitacora();
              }
            }
          })
          .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'caja_logs' }, payload => {
            // Borrado de operación hecho desde otro equipo: solo se quita la fila; saldos y piezas
            // llegan por sus propios canales (caja_state / caja_inventory).
            const idBorrado = payload.old && payload.old.id;
            if (idBorrado && quitarLogLocal(idBorrado) && !isUserTyping() && typeof cargarBitacora === 'function') {
              cargarBitacora();
            }
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'cierre_reports' }, payload => {
            if (payload.new && payload.new.date_str) {
              const reports = DB.get('cierre_reports', {});
              reports[payload.new.date_str] = payload.new.report_json || payload.new;
              dbCache['cierre_reports'] = reports;
              localStorage.setItem('lc5_cierre_reports', JSON.stringify(reports));
              if (typeof refrescarPantallas === 'function') {
                refrescarPantallas();
              }
            }
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'yastas_import_jobs' }, payload => {
            if (payload.new && payload.new.estado === 'importado') {
              console.log('[Supabase Realtime] Reporte de Yastás importado:', payload.new);
              if (typeof mostrarToast === 'function') {
                mostrarToast(`¡Reporte de Yastás del ${payload.new.fecha} actualizado automáticamente!`, 'success');
              }
              const modal = document.getElementById('modal-encuadre-yastas');
              if (modal && !modal.classList.contains('hidden') && typeof encRecargar === 'function') {
                encRecargar();
              }
            }
          })
          .subscribe((estado) => {
            if (canal !== canalRealtime) return;
            if (estado === 'SUBSCRIBED') refrescarBalancesDesdeNube();
            else if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT' || estado === 'CLOSED') programarReconexionRealtime();
          });
      } catch (e) {
        console.warn("[Supabase Realtime] Notificación:", e.message || e);
        programarReconexionRealtime();
      }
    }

    const dbCache = {};
    const DB = {
      get: (key, def) => {
        if (dbCache[key] !== undefined) return dbCache[key];
        const item = localStorage.getItem('lc5_' + key);
        if (item) {
          try {
            dbCache[key] = JSON.parse(item);
            return dbCache[key];
          } catch (e) {}
        }
        dbCache[key] = def;
        return def;
      },
      set: (key, val) => {
        dbCache[key] = val;
        localStorage.setItem('lc5_' + key, JSON.stringify(val));
        return syncToSupabase(key, val);
      },
      clearCache: () => {
        for (let k in dbCache) delete dbCache[k];
      },
      init: async () => {
        await fetchInitialFromSupabase();
        suscribirseARealtimeSupabase();
        if (!localStorage.getItem('lc5_inventory')) {
          dbCache['inventory'] = {1000:0,500:0,200:0,100:0,50:0,20:0,10:0,5:0,2:0,1:0,0.5:0};
          localStorage.setItem('lc5_inventory', JSON.stringify(dbCache['inventory']));
        } else {
          const inv = DB.get('inventory', {});
          if (inv['0.5'] === undefined) {
            inv['0.5'] = 0;
            dbCache['inventory'] = inv;
            localStorage.setItem('lc5_inventory', JSON.stringify(inv));
          }
        }
        if (!localStorage.getItem('lc5_inventoryBoveda')) {
          dbCache['inventoryBoveda'] = {1000:0,500:0,200:0,100:0,50:0,20:0,10:0,5:0,2:0,1:0,0.5:0};
          localStorage.setItem('lc5_inventoryBoveda', JSON.stringify(dbCache['inventoryBoveda']));
        } else {
          const invB = DB.get('inventoryBoveda', {});
          if (invB['0.5'] === undefined) {
            invB['0.5'] = 0;
            dbCache['inventoryBoveda'] = invB;
            localStorage.setItem('lc5_inventoryBoveda', JSON.stringify(invB));
          }
        }
        if (!localStorage.getItem('lc5_balances')) {
          dbCache['balances'] = {yastasTerminal:0, yastasEfectivo:0, banorte:0, meli:0, tconecta:0, transferencia:0, boveda:0, bbva:0, capital:0, banamex:0};
          localStorage.setItem('lc5_balances', JSON.stringify(dbCache['balances']));
        } else {
          // Migración automática de Yestas a Yestas y Banamex
          const bal = DB.get('balances', {});
          let mod = false;
          if (bal.yastas !== undefined) {
            bal.yastasTerminal = bal.yastas;
            bal.yastasEfectivo = 0;
            delete bal.yastas;
            mod = true;
          }
          if (bal.banamex === undefined) {
            bal.banamex = 0;
            mod = true;
          }
          if (mod) {
            dbCache['balances'] = bal;
            localStorage.setItem('lc5_balances', JSON.stringify(bal));
          }
        }
        if (!localStorage.getItem('lc5_state')) {
          dbCache['state'] = { session_active: false, operator: null };
          localStorage.setItem('lc5_state', JSON.stringify(dbCache['state']));
        }
        if (!localStorage.getItem('lc5_logs')) DB.set('logs', []);
        if (!localStorage.getItem('lc5_historical_logs')) DB.set('historical_logs', []);
        if (!localStorage.getItem('lc5_historical_logs_by_date')) DB.set('historical_logs_by_date', {});
        getLowStockThresholds();
      }
    };

    const fmt = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

    // === BOOTSTRAP ===
    window.addEventListener('online', async function() {
      mostrarToast("Conexión restablecida. Actualizando información...", "info");
      await reintentarSincronizacionPendiente();
      setTimeout(() => { window.location.reload(); }, 1500);
    });

    // Al volver a la ventana, y cada minuto mientras está visible, se releen los saldos de la nube: un equipo que perdió
    // eventos de tiempo real no se queda con saldos viejos en pantalla.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') refrescarBalancesDesdeNube();
    });
    window.addEventListener('focus', () => refrescarBalancesDesdeNube());
    setInterval(() => {
      if (document.visibilityState === 'visible') refrescarBalancesDesdeNube();
    }, 60000);

    // Restauración desde bfcache (navegación atrás/adelante o pestaña suspendida):
    // el navegador repinta el DOM congelado tal cual estaba al salir -- SIN volver a
    // ejecutar window.onload -- por lo que campos volátiles como "Monto del Depósito"
    // (op-cambio-deposito) pueden reaparecer con el último valor tecleado (ej. "1210")
    // sin que nadie lo haya escrito. Forzamos una recarga limpia en ese caso.
    window.addEventListener('pageshow', function(event) {
      if (event.persisted) {
        location.reload();
      }
    });

    let dbInitPromise = null;

    window.onload = async function() {
      const passInput = document.getElementById('global-lock-password');
      if (passInput) {
        passInput.focus();
        passInput.addEventListener('keydown', function(e) {
          if (e.key === 'Enter') {
            desbloquearPlataforma();
          }
        });
      }

      dbInitPromise = DB.init();
      await dbInitPromise;
      actualizarBadgeSincronizacion();
      
      const unlocked = sessionStorage.getItem('caja_app_unlocked') === 'true';
      if (unlocked) {
        const lockScreen = document.getElementById('pantalla-bloqueo-global');
        const appWrapper = document.getElementById('app-wrapper');
        if (lockScreen) lockScreen.classList.add('hidden');
        if (appWrapper) appWrapper.classList.remove('hidden');
        inicializarSistemaDespuesDeDesbloqueo();
      }
    };

    async function inicializarSistemaDespuesDeDesbloqueo() {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const todayStr = `${year}-${month}-${day}`;
      
      const filtroFecha = document.getElementById('filtro-fecha');
      if (filtroFecha) {
        filtroFecha.value = todayStr;
      }

      // Migración automática de registros antiguos a la nueva estructura agrupada por fecha
      if (localStorage.getItem('lc5_historical_logs') && !localStorage.getItem('lc5_historical_logs_by_date')) {
        try {
          const oldHist = JSON.parse(localStorage.getItem('lc5_historical_logs')) || [];
          const newHist = {};
          oldHist.forEach(log => {
            let dStr = log.date;
            if (!dStr && log.id) {
              const d = new Date(log.id);
              const y = d.getFullYear();
              const m = String(d.getMonth() + 1).padStart(2, '0');
              const dd = String(d.getDate()).padStart(2, '0');
              dStr = `${y}-${m}-${dd}`;
              log.date = dStr;
            }
            if (!dStr) {
              dStr = todayStr;
              log.date = dStr;
            }
            if (!newHist[dStr]) {
              newHist[dStr] = [];
            }
            newHist[dStr].push(log);
          });
          localStorage.setItem('lc5_historical_logs_by_date', JSON.stringify(newHist));
        } catch (e) {
          console.error("Error al migrar logs históricos:", e);
        }
      }

      const state = DB.get('state', { session_active: false, operator: null, opened_date: null });
      sessionActive = state.session_active;
      activeOperator = state.operator;

      // 2. Ejecutar bypass de pre-apertura y alertas de cierre sobre el estado final obtenido
      if (sessionActive && DB.get('state', {}).opened_date && DB.get('state', {}).opened_date !== todayStr) {
        // --- EVITAR CONFLICTOS POR PRE-APERTURA (FOOLPROOF) ---
        const currentLogs = DB.get('logs', []);
        const nonOpeningLogs = currentLogs.filter(log => log.category !== 'Apertura');
        
        if (nonOpeningLogs.length === 0) {
          const state = DB.get('state', {});
          state.opened_date = todayStr;
          state.opened_time = now.toLocaleTimeString();
          DB.set('state', state);

          if (currentLogs.length > 0) {
            currentLogs[0].date = todayStr;
            currentLogs[0].time = now.toLocaleTimeString();
            DB.set('logs', currentLogs);
          }
          console.log(`Auto-actualización de pre-apertura de turno detectada. Turno movido al día de hoy (${todayStr}).`);
        } else {
          // Hay movimientos reales y el turno cruzó de día -- avisar sin bloquear (el operador decide cuándo cerrarlo)
          mostrarAvisoTurnoCruzadoDia();
        }
      }

      if (localStorage.getItem('lc5_theme') === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        document.documentElement.classList.add('dark');
        document.getElementById('body-el').classList.remove('bg-slate-50', 'text-slate-800');
        document.getElementById('body-el').classList.add('bg-slate-900', 'text-slate-100');
        document.getElementById('theme-icon').setAttribute('data-lucide', 'sun');
      }

      evaluarModoNocturnoProgramado();

      cargarDropdownOperadores();
      construirInputsDesglose();
      refrescarPantallas();
      if (typeof intentarSubirCierresPendientes === 'function') intentarSubirCierresPendientes();
      initCalcDragging();
      setupGlobalInputOverrides();
      setInterval(actualizarBadgeTurnoDuracion, 10 * 60 * 1000); // Refrescar duración del turno cada 10 min sin necesidad de interacción

      const outInputs = document.querySelectorAll('[id^="cambio-out-"]');
      outInputs.forEach(inp => {
        inp.addEventListener('focus', function() {
          if (this.value === '0' || this.value === '') {
            this.value = '';
          } else {
            this.select();
          }
        });
        inp.addEventListener('blur', function() {
          if (this.value.trim() === '') {
            this.value = '0';
          }
        });
      });
      
      // Enter en PIN
      document.getElementById('pin-input').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') validarPIN();
      });

      // Teclado físico en Calculadora
      document.addEventListener('keydown', function(e) {
        const calcOpen = !document.getElementById('calc-widget').classList.contains('hidden');
        if (!calcOpen) return;
        
        // Si el foco está en un campo de texto/número, no capturar para la calculadora
        if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'SELECT')) {
          return;
        }
        
        let targetKey = null;

        if (e.key >= '0' && e.key <= '9') {
          pressCalc(e.key);
          targetKey = e.key;
        } else if (e.key === '.' || e.key === ',') {
          pressCalc('.');
          targetKey = '.';
        } else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/') {
          pressCalc(e.key);
          targetKey = e.key;
        } else if (e.key === 'Enter' || e.key === '=') {
          e.preventDefault();
          pressCalc('=');
          targetKey = '=';
        } else if (e.key === 'Escape') {
          pressCalc('C');
          targetKey = 'C';
        } else if (e.key === 'Backspace') {
          pressCalc('Backspace');
          targetKey = 'Backspace';
        }

        // Efecto visual de click
        if (targetKey) {
          const btn = Array.from(document.querySelectorAll('#calc-widget button')).find(b => b.getAttribute('data-calc-btn') === targetKey);
          if (btn) {
            btn.classList.add('bg-indigo-500', 'scale-95');
            setTimeout(() => {
              btn.classList.remove('bg-indigo-500', 'scale-95');
            }, 100);
          }
        }
      });

      lucide.createIcons();
    };

    // === CONFIGURACIÓN Y AUTO-BORRADO DE CERO AL FOCALIZAR ===
    function setupGlobalInputOverrides() {
      const inputs = [
        document.getElementById('apertura-yastas'),
        document.getElementById('op-monto-manual'),
        document.getElementById('edicion-monto-input')
      ];

      inputs.forEach(inp => {
        if (!inp) return;
        inp.addEventListener('focus', function() {
          if (this.value === '0' || this.value === '') {
            this.value = '';
          } else {
            this.select();
          }
        });
        inp.addEventListener('blur', function() {
          if (this.value.trim() === '') {
            this.value = '0';
          }
          calcularTotalLocal();
        });
      });
    }

    // === CONSTRUCCIÓN DINÁMICA DE LA CHAROLA ===
    function construirInputsDesglose() {
      const inventory = DB.get('inventory', {});

      const renderContainers = (containerPrefix, isApertura) => {
        const buildRows = (arr, id, type) => {
          const container = document.getElementById(id);
          container.innerHTML = '';
          arr.forEach(d => {
            const row = document.createElement('div');
            row.className = 'flex items-center gap-3 bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 p-3 rounded-2xl hover:border-indigo-400 hover:bg-white dark:hover:bg-slate-900 hover:shadow-sm transition duration-150';
            
            const badgeBg = type === 'billete' ? 'bg-indigo-600 text-white' : 'bg-amber-500 text-slate-900';
            const displayLabel = d === 0.5 ? '50¢' : `$${d}`;
            row.innerHTML = `
              <div class="w-16 text-center py-2 rounded-xl text-sm font-black shadow-sm ${badgeBg}">
                ${displayLabel}
              </div>
              <div class="flex-grow flex flex-col">
                <span class="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Cantidad</span>
                <input type="number" 
                       id="${containerPrefix}-${d}" 
                       data-denom="${d}" 
                       data-type="${type}"
                       min="0" 
                       value="0" 
                       placeholder="0" 
                       oninput="calcularTotalLocal()" 
                       class="denom-input-field w-full bg-transparent border-b border-slate-200 dark:border-slate-700 focus:border-indigo-500 text-base font-black text-slate-800 dark:text-white text-center outline-none py-1">
              </div>
              <div class="w-20 text-right flex flex-col justify-end">
                <span class="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Total</span>
                <span id="${containerPrefix}-sub-${d}" class="text-xs font-black text-slate-700 dark:text-slate-300 font-mono">$0.00</span>
              </div>
            `;
            container.appendChild(row);

            const inputEl = row.querySelector('input');
            inputEl.addEventListener('focus', function() {
              if (this.value === '0' || this.value === '') {
                this.value = '';
              } else {
                this.select();
              }
            });
            inputEl.addEventListener('blur', function() {
              if (this.value.trim() === '') {
                this.value = '0';
              }
              calcularTotalLocal();
            });
          });
        };

        if (isApertura) {
          buildRows(Denominations.billetes, 'apertura-billetes-container', 'billete');
          buildRows(Denominations.monedas, 'apertura-monedas-container', 'moneda');
        } else {
          buildRows(Denominations.billetes, 'dash-billetes-container', 'billete');
          buildRows(Denominations.monedas, 'dash-monedas-container', 'moneda');
        }
      };

      renderContainers('apertura', true);
      renderContainers('dash', false);
    }

    // === CÁLCULO DE TOTALES ===
    function calcularTotalLocal() {
      const isApertura = !sessionActive;
      const prefix = isApertura ? 'apertura' : 'dash';
      
      let sum = 0;
      const inputs = document.querySelectorAll(`.denom-input-field[id^="${prefix}-"]`);
      
      inputs.forEach(inp => {
        const denom = parseFloat(inp.getAttribute('data-denom'));
        const cant = parseInt(inp.value) || 0;
        const rowTotal = denom * cant;
        sum += rowTotal;

        document.getElementById(`${prefix}-sub-${denom}`).innerText = fmt.format(rowTotal);
      });

      if (isApertura) {
        document.getElementById('apertura-total-caja').innerText = fmt.format(sum);
        
        const yastasInput = document.getElementById('apertura-yastas');
        const yastasVal = yastasInput ? (parseFloat(yastasInput.value) || 0) : 0;
        
        const yastasValEl = document.getElementById('apertura-total-yastas-val');
        if (yastasValEl) yastasValEl.innerText = fmt.format(yastasVal);
        
        const totalOperativo = sum + yastasVal;
        const totalOperativoEl = document.getElementById('apertura-total-operativo');
        if (totalOperativoEl) totalOperativoEl.innerText = fmt.format(totalOperativo);
      } else {
        const srv = document.getElementById('op-service').value;
        if (srv === 'cambio') {
          calcularCambioEfectivo();
          return;
        }
        if (srv === 'yastas' && currentOpType === 'redeposito') {
          calcularDiferenciaRedeposito();
          return;
        }
        if (srv === 'capital' && currentOpType === 'ingreso' && modoAnexarCapital === 'efectivo') {
          calcularTotalAnexarCapital();
        }

        document.getElementById('op-monto-desglosado').innerText = fmt.format(sum);
        
        const btn = document.getElementById('btn-procesar-operacion');
        if (btn) {
          btn.disabled = false;
          btn.classList.remove('opacity-50', 'cursor-not-allowed');
        }

        if (srv === 'banorte') {
          if (btn) btn.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Autorizar Banorte`;
        } else {
          if (btn) btn.innerHTML = sum > 0 
            ? `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Registrar ${fmt.format(sum)}` 
            : `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Autorizar Operación`;
        }
        
        calcularCambioOperacion();
        calcularRetiroOperacion();
        calcularBovedaOperacion();
        lucide.createIcons();
      }
    }

    function limpiarDesglose(silent = false) {
      try {
        // 1. Limpiar primero e incondicionalmente todos los campos de texto e inputs de TODAS las cajas
        [
          'op-monto-manual', 'op-concepto-transferencia', 'op-motivo-capital', 
          'op-ubicacion-boveda', 'op-monto-boveda', 'cap-motivo', 'cap-monto-terminal', 
          'op-cambio-deposito', 'op-retiro-monto', 'op-recarga-monto',
          'redep-monto-retiro', 'redep-monto-deposito'
        ].forEach(id => {
          const el = document.getElementById(id);
          if (el) {
            el.value = '';
            try { el.dispatchEvent(new Event('input')); } catch(e) {}
          }
        });

        // 2. Limpiar todos los campos de denominación (charola)
        const inputs = document.querySelectorAll('.denom-input-field');
        inputs.forEach(inp => {
          inp.value = '0';
          const denom = inp.getAttribute('data-denom');
          if (denom) {
            const prefix = inp.id ? inp.id.split('-')[0] : 'dash';
            const sub = document.getElementById(`${prefix}-sub-${denom}`);
            if (sub) sub.innerText = fmt.format(0);
          }
        });

        // 3. Resetear cambio de efectivo
        const idsCambioOut = [
          'cambio-out-1000', 'cambio-out-500', 'cambio-out-200', 'cambio-out-100',
          'cambio-out-50', 'cambio-out-20', 'cambio-out-m10', 'cambio-out-m5',
          'cambio-out-m2', 'cambio-out-m1', 'cambio-out-m05'
        ];
        idsCambioOut.forEach(id => {
          const el = document.getElementById(id);
          if (el) el.value = '0';
        });

        // 4. Resetear estado de re-depósito
        if (typeof redepositoRetiros !== 'undefined') redepositoRetiros = [];
        if (typeof redepositoCambioManualPiezas !== 'undefined') redepositoCambioManualPiezas = {};
        const redepRetiroInput = document.getElementById('redep-monto-retiro');
        if (redepRetiroInput) redepRetiroInput.value = '';
        const redepDepInput = document.getElementById('redep-monto-deposito');
        if (redepDepInput) redepDepInput.value = '';
        if (typeof renderListaRetiros === 'function') renderListaRetiros();
        if (typeof calcularDiferenciaRedeposito === 'function') calcularDiferenciaRedeposito();

        // 4b. Tipo de Retiro Yastas (Normal/Getnet) SIEMPRE vuelve a Normal -- nunca debe quedar "pegado" en Getnet
        if (typeof setTipoRetiroYastas === 'function') setTipoRetiroYastas('normal');

        // 5. Resetear etiquetas visuales de totales
        const totalCharolaEl = document.getElementById('dash-charola-total');
        if (totalCharolaEl) totalCharolaEl.innerText = fmt.format(0);

        const capTotalDisplay = document.getElementById('cap-total-display');
        if (capTotalDisplay) capTotalDisplay.innerText = fmt.format(0);

        const recibidoLabel = document.getElementById('op-cambio-recibido-label');
        if (recibidoLabel) recibidoLabel.innerText = '$0.00';

        const resWrap = document.getElementById('op-cambio-resultado-wrapper'); 
        if (resWrap) { resWrap.classList.add('hidden'); resWrap.innerHTML = ''; }
        
        const retWrap = document.getElementById('op-retiro-resultado-wrapper'); 
        if (retWrap) { retWrap.classList.add('hidden'); retWrap.innerHTML = ''; }

        currentSugerenciaCambio = null;
        currentManualCambioPieces = {};
        try { setCambioModo('sugerido'); } catch(e) {}
        try { calcularTotalLocal(); } catch(e) {}
        try { calcularCambioOperacion(); } catch(e) {}
        try { calcularCambioEfectivo(); } catch(e) {}
        try { calcularTotalAnexarCapital(); } catch(e) {}

        // Resetear campos de retiro asistido
        currentSugerenciaRetiro = null;
        currentDevolucionRetiro = {};
        try { setRetiroModo('sugerido'); } catch(e) {}

        // Resetear campos de recarga
        try { actualizarMontoRecarga(); } catch(e) {}

        if (!silent) {
          mostrarToast("Campos limpios", "info");
        }
      } catch (err) {
        console.error('[limpiarDesglose] Error:', err);
      }
    }

    // === SWITCH DE TEMA ===
    function setTemaModo(modoDark) {
      const bodyEl = document.getElementById('body-el');
      if (!bodyEl) return;
      
      if (!modoDark) {
        document.body.removeAttribute('data-theme');
        document.documentElement.classList.remove('dark');
        bodyEl.classList.remove('bg-slate-900', 'text-slate-100');
        bodyEl.classList.add('bg-slate-50', 'text-slate-800');
        localStorage.setItem('lc5_theme', 'light');
        const icon = document.getElementById('theme-icon');
        if (icon) icon.setAttribute('data-lucide', 'moon');
      } else {
        document.body.setAttribute('data-theme', 'dark');
        document.documentElement.classList.add('dark');
        bodyEl.classList.remove('bg-slate-50', 'text-slate-800');
        bodyEl.classList.add('bg-slate-900', 'text-slate-100');
        localStorage.setItem('lc5_theme', 'dark');
        const icon = document.getElementById('theme-icon');
        if (icon) icon.setAttribute('data-lucide', 'sun');
      }
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function toggleTheme() {
      const isDark = document.body.getAttribute('data-theme') === 'dark';
      setTemaModo(!isDark);
    }

    // === FUNCIONES DE MODO NOCTURNO AUTOMÁTICO ===
    function abrirModalConfigTema() {
      const modal = document.getElementById('modal-config-tema');
      if (!modal) return;
      
      const autoEnabled = localStorage.getItem('lc5_theme_auto_enabled') === 'true';
      const autoType = localStorage.getItem('lc5_theme_auto_type') || 'standard';
      const startTime = localStorage.getItem('lc5_theme_start_time') || '19:00';
      const endTime = localStorage.getItem('lc5_theme_end_time') || '07:00';
      
      const switchEl = document.getElementById('tema-switch-auto');
      if (switchEl) switchEl.checked = autoEnabled;
      
      if (autoType === 'custom') {
        const opCustom = document.getElementById('tema-op-custom');
        if (opCustom) opCustom.checked = true;
      } else {
        const opStandard = document.getElementById('tema-op-standard');
        if (opStandard) opStandard.checked = true;
      }
      
      const inputStart = document.getElementById('tema-hora-inicio');
      const inputEnd = document.getElementById('tema-hora-fin');
      if (inputStart) inputStart.value = startTime;
      if (inputEnd) inputEnd.value = endTime;
      
      toggleModoAutoSwitch();
      modal.classList.remove('hidden');
    }

    function cerrarModalConfigTema() {
      const modal = document.getElementById('modal-config-tema');
      if (modal) modal.classList.add('hidden');
    }

    function toggleModoAutoSwitch() {
      const switchEl = document.getElementById('tema-switch-auto');
      const opciones = document.getElementById('tema-opciones-horario');
      if (!switchEl || !opciones) return;
      
      if (switchEl.checked) {
        opciones.classList.remove('hidden');
        actualizarVisibilidadHorariosCustom();
      } else {
        opciones.classList.add('hidden');
      }
    }

    function actualizarVisibilidadHorariosCustom() {
      const opCustom = document.getElementById('tema-op-custom');
      const customInputs = document.getElementById('tema-inputs-custom');
      if (!opCustom || !customInputs) return;
      
      if (opCustom.checked) {
        customInputs.classList.remove('hidden');
      } else {
        customInputs.classList.add('hidden');
      }
    }

    function guardarConfigTema() {
      const switchEl = document.getElementById('tema-switch-auto');
      const autoEnabled = switchEl ? switchEl.checked : false;
      localStorage.setItem('lc5_theme_auto_enabled', autoEnabled ? 'true' : 'false');
      
      if (autoEnabled) {
        const opCustom = document.getElementById('tema-op-custom');
        const autoType = (opCustom && opCustom.checked) ? 'custom' : 'standard';
        localStorage.setItem('lc5_theme_auto_type', autoType);
        
        const startTime = document.getElementById('tema-hora-inicio') ? document.getElementById('tema-hora-inicio').value : '19:00';
        const endTime = document.getElementById('tema-hora-fin') ? document.getElementById('tema-hora-fin').value : '07:00';
        localStorage.setItem('lc5_theme_start_time', startTime);
        localStorage.setItem('lc5_theme_end_time', endTime);
        
        evaluarModoNocturnoProgramado();
        mostrarToast("Ajustes de Modo Nocturno Automático guardados.", "success");
      } else {
        mostrarToast("Modo Automático desactivado. Modo manual activo.", "info");
      }
      cerrarModalConfigTema();
    }

    function evaluarModoNocturnoProgramado() {
      const autoEnabled = localStorage.getItem('lc5_theme_auto_enabled') === 'true';
      if (!autoEnabled) return;
      
      const autoType = localStorage.getItem('lc5_theme_auto_type') || 'standard';
      let startStr = '19:00';
      let endStr = '07:00';
      
      if (autoType === 'custom') {
        startStr = localStorage.getItem('lc5_theme_start_time') || '19:00';
        endStr = localStorage.getItem('lc5_theme_end_time') || '07:00';
      }
      
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      
      const [sH, sM] = startStr.split(':').map(Number);
      const [eH, eM] = endStr.split(':').map(Number);
      
      const startMinutes = (sH || 0) * 60 + (sM || 0);
      const endMinutes = (eH || 0) * 60 + (eM || 0);
      
      let shouldBeDark = false;
      if (startMinutes <= endMinutes) {
        // Mismo día (ej. 08:00 a 18:00)
        shouldBeDark = currentMinutes >= startMinutes && currentMinutes < endMinutes;
      } else {
        // Cruza medianoche (ej. 19:00 a 07:00)
        shouldBeDark = currentMinutes >= startMinutes || currentMinutes < endMinutes;
      }
      
      const isCurrentlyDark = document.body.getAttribute('data-theme') === 'dark';
      if (shouldBeDark && !isCurrentlyDark) {
        setTemaModo(true);
      } else if (!shouldBeDark && isCurrentlyDark) {
        setTemaModo(false);
      }
    }

    // Intervalo de evaluación continua cada 60 segundos
    setInterval(evaluarModoNocturnoProgramado, 60000);

    // === ALTERNANCIA DE SUBVISTAS (TABLERO vs BITÁCORA) ===
    function mostrarSubvista(vista) {
      if (!sessionActive) return;
      const mainView = document.getElementById('dash-main-view');
      const bitacoraView = document.getElementById('dash-bitacora-view');
      const cierreView = document.getElementById('dash-cierre-view');
      const btnBitacora = document.getElementById('btn-abrir-bitacora');
      
      // Esconder todas primero
      if (mainView) mainView.classList.add('hidden');
      if (bitacoraView) bitacoraView.classList.add('hidden');
      if (cierreView) cierreView.classList.add('hidden');
      
      if (vista === 'bitacora') {
        if (bitacoraView) bitacoraView.classList.remove('hidden');
        if (btnBitacora) {
          btnBitacora.innerHTML = `
            <i data-lucide="layout-dashboard" class="w-4.5 h-4.5"></i>
            <span class="hidden md:inline">Tablero</span>
          `;
          btnBitacora.setAttribute('onclick', "mostrarSubvista('tablero')");
          btnBitacora.setAttribute('title', "Volver al Tablero");
        }
        cargarBitacora();
      } else if (vista === 'cierre') {
        if (cierreView) cierreView.classList.remove('hidden');
        if (typeof calcularTotalCierre === 'function') calcularTotalCierre();
      } else {
        if (mainView) mainView.classList.remove('hidden');
        if (btnBitacora) {
          btnBitacora.innerHTML = `
            <i data-lucide="file-text" class="w-4.5 h-4.5"></i>
            <span class="hidden md:inline">Bitácora</span>
          `;
          btnBitacora.setAttribute('onclick', "mostrarSubvista('bitacora')");
          btnBitacora.setAttribute('title', "Ver Bitácora de Movimientos");
        }
      }
      lucide.createIcons();
      sincronizarEstadoActivoInicial();
    }

    // === CONTROL DE VISTAS (PÁGINA 1: Apertura de Turno, PÁGINA 2: Tablero/Dashboard) ===
    // === INDICADOR DE DURACIÓN REAL DEL TURNO Y AVISO DE TURNO CRUZADO DE DÍA ===
    // El "inicio real" de operación se ancla al primer movimiento de Yastás del turno activo
    // (no a la hora de apertura) -- es el indicador oficial de que ya están operando la caja.
    function obtenerInicioOperacionReal() {
      const logs = DB.get('logs', []) || [];
      let earliest = null;
      logs.forEach(l => {
        if (!l || !l.category) return;
        const cat = l.category.toUpperCase();
        const esYastas = cat === 'YASTAS' || cat.startsWith('YASTAS_') || cat.endsWith('_YASTAS');
        if (esYastas && l.timestamp) {
          const t = new Date(l.timestamp).getTime();
          if (!isNaN(t) && (earliest === null || t < earliest)) earliest = t;
        }
      });
      return earliest;
    }

    function actualizarBadgeTurnoDuracion() {
      const nombreEl = document.getElementById('cajero-nombre');
      const badgeEl = document.getElementById('cajero-badge');
      const dotEl = document.getElementById('cajero-badge-dot');
      if (!nombreEl || !badgeEl || !dotEl || !sessionActive) return;

      const coloresBadge = ['bg-emerald-50', 'dark:bg-emerald-950', 'border-emerald-100', 'dark:border-emerald-800',
        'bg-amber-50', 'dark:bg-amber-950', 'border-amber-200', 'dark:border-amber-800',
        'bg-rose-50', 'dark:bg-rose-950', 'border-rose-200', 'dark:border-rose-800'];
      const coloresTexto = ['text-emerald-700', 'text-amber-700', 'dark:text-amber-400', 'text-rose-700', 'dark:text-rose-400'];
      const coloresDot = ['bg-emerald-500', 'bg-amber-500', 'bg-rose-500'];
      badgeEl.classList.remove(...coloresBadge);
      nombreEl.classList.remove(...coloresTexto);
      dotEl.classList.remove(...coloresDot);

      const inicioReal = obtenerInicioOperacionReal();
      const nombreBase = activeOperator || 'Turno Activo';

      if (!inicioReal) {
        // Sin movimientos de Yastás todavía -- sin urgencia que marcar
        nombreEl.innerText = nombreBase;
        badgeEl.classList.add('bg-emerald-50', 'dark:bg-emerald-950', 'border-emerald-100', 'dark:border-emerald-800');
        nombreEl.classList.add('text-emerald-700');
        dotEl.classList.add('bg-emerald-500');
        return;
      }

      const horas = (Date.now() - inicioReal) / 3600000;
      if (horas >= 18) {
        nombreEl.innerText = `${nombreBase} (${Math.floor(horas)}h)`;
        badgeEl.classList.add('bg-rose-50', 'dark:bg-rose-950', 'border-rose-200', 'dark:border-rose-800');
        nombreEl.classList.add('text-rose-700', 'dark:text-rose-400');
        dotEl.classList.add('bg-rose-500');
      } else if (horas >= 13) {
        nombreEl.innerText = `${nombreBase} (${Math.floor(horas)}h)`;
        badgeEl.classList.add('bg-amber-50', 'dark:bg-amber-950', 'border-amber-200', 'dark:border-amber-800');
        nombreEl.classList.add('text-amber-700', 'dark:text-amber-400');
        dotEl.classList.add('bg-amber-500');
      } else {
        nombreEl.innerText = nombreBase;
        badgeEl.classList.add('bg-emerald-50', 'dark:bg-emerald-950', 'border-emerald-100', 'dark:border-emerald-800');
        nombreEl.classList.add('text-emerald-700');
        dotEl.classList.add('bg-emerald-500');
      }
    }

    function mostrarAvisoTurnoCruzadoDia() {
      const banner = document.getElementById('banner-turno-cruzado-dia');
      if (!banner) return;
      const state = DB.get('state', {});
      const inicioReal = obtenerInicioOperacionReal();
      const horas = inicioReal !== null ? Math.floor((Date.now() - inicioReal) / 3600000) : null;

      const titulo = document.getElementById('banner-turno-titulo');
      const desc = document.getElementById('banner-turno-desc');
      if (titulo) titulo.innerText = `Turno abierto desde el ${state.opened_date || '---'}`;
      if (desc) {
        desc.innerText = horas !== null
          ? `Ya llevas ${horas} horas trabajando en este turno sin cerrarlo.`
          : `Este turno sigue abierto de un día anterior sin cerrarlo.`;
      }
      banner.classList.remove('hidden');
      if (window.lucide) lucide.createIcons();
    }

    function cerrarBannerTurnoCruzado() {
      const banner = document.getElementById('banner-turno-cruzado-dia');
      if (banner) banner.classList.add('hidden');
    }

    function irACerrarTurnoDesdeBanner() {
      cerrarBannerTurnoCruzado();
      if (typeof cerrarTurno === 'function') cerrarTurno();
    }

    function refrescarPantallas() {
      const vistaApertura = document.getElementById('vista-apertura');
      const vistaDashboard = document.getElementById('vista-dashboard');
      const cajeroBadge = document.getElementById('cajero-badge');
      const btnCerrarTurno = document.getElementById('btn-cerrar-turno');
      const btnVerPiezas = document.getElementById('btn-ver-piezas');

      // Resetear filtros de la bitácora al cambiar estado de sesión
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const todayStr = `${year}-${month}-${day}`;
      
      const filtroFecha = document.getElementById('filtro-fecha');
      if (filtroFecha) filtroFecha.value = todayStr;
      
      if (document.getElementById('filtro-tipo')) document.getElementById('filtro-tipo').value = 'todos';
      if (document.getElementById('filtro-cuenta')) document.getElementById('filtro-cuenta').value = 'todas';
      if (document.getElementById('filtro-operador')) document.getElementById('filtro-operador').value = 'todos';

      cargarSaldosDigitales();
      cargarBitacora();

      // Referencias a los botones de la barra superior (cabecera)
      const btnHeaderCalc = document.getElementById('btn-header-calc');
      const btnHeaderIva = document.getElementById('btn-header-iva');
      const btnHeaderUsers = document.getElementById('btn-header-users');
      const btnHeaderBitacora = document.getElementById('btn-abrir-bitacora');

      if (sessionActive) {
        // Mostrar segunda página (dashboard) y ocultar primera (apertura)
        vistaApertura.classList.add('hidden');
        vistaDashboard.classList.remove('hidden');
        
        cajeroBadge.classList.remove('hidden');
        btnCerrarTurno.classList.remove('hidden');
        btnVerPiezas.classList.remove('hidden');
        document.getElementById('cajero-nombre').innerText = activeOperator || 'Turno Activo';
        actualizarBadgeTurnoDuracion();

        // Habilitar botones de utilidades de la cabecera
        if (btnHeaderCalc) btnHeaderCalc.classList.remove('opacity-40', 'pointer-events-none');
        if (btnHeaderIva) btnHeaderIva.classList.remove('opacity-40', 'pointer-events-none');
        if (btnHeaderUsers) btnHeaderUsers.classList.remove('opacity-40', 'pointer-events-none');
        if (btnHeaderBitacora) btnHeaderBitacora.classList.remove('opacity-40', 'pointer-events-none');

        actualizarFormularioOperacion();
        limpiarDesglose(true);
      } else {
        // Mostrar primera página (apertura) y ocultar segunda (dashboard)
        vistaApertura.classList.remove('hidden');
        vistaDashboard.classList.add('hidden');
        
        cajeroBadge.classList.add('hidden');
        btnCerrarTurno.classList.add('hidden');
        btnVerPiezas.classList.add('hidden');

        // Desactivar botones de utilidades de la cabecera durante configuración de apertura
        if (btnHeaderCalc) btnHeaderCalc.classList.add('opacity-40', 'pointer-events-none');
        if (btnHeaderIva) btnHeaderIva.classList.add('opacity-40', 'pointer-events-none');
        if (btnHeaderUsers) btnHeaderUsers.classList.add('opacity-40', 'pointer-events-none');
        if (btnHeaderBitacora) btnHeaderBitacora.classList.add('opacity-40', 'pointer-events-none');
        
        // Resetear subvista a tablero
        const mainView = document.getElementById('dash-main-view');
        const bitacoraView = document.getElementById('dash-bitacora-view');
        const btnBitacora = document.getElementById('btn-abrir-bitacora');
        if (mainView) mainView.classList.remove('hidden');
        if (bitacoraView) bitacoraView.classList.add('hidden');
        if (btnBitacora) {
          btnBitacora.innerHTML = `
            <i data-lucide="file-text" class="w-4.5 h-4.5"></i>
            <span class="hidden md:inline">Bitácora</span>
          `;
          btnBitacora.setAttribute('onclick', "mostrarSubvista('bitacora')");
          btnBitacora.setAttribute('title', "Ver Bitácora de Movimientos");
        }

        
        // Apertura siempre en blanco: Limpiar campos de efectivo y saldo inicial de forma incondicional
        const yastasInput = document.getElementById('apertura-yastas');
        if (yastasInput) yastasInput.value = "";
        limpiarDesglose(true);
      }
      if (typeof evaluarGatekeeper === 'function') {
        evaluarGatekeeper();
      }
    }

    function formatSignedCurrency(val) {
      if (val === 0) return fmt.format(0);
      const sign = val > 0 ? '+' : '';
      return sign + fmt.format(val);
    }

    function cargarSaldosDigitales() {
      const balances = DB.get('balances', {});
      const inventory = DB.get('inventory', {});
      const inventoryBoveda = DB.get('inventoryBoveda', {});

      // Inicializar el saldo base de Meli al valor actual si no está definido
      if (typeof balances.meliBase === 'undefined') {
        balances.meliBase = balances.meli || 0;
        dbCache['balances'] = balances;
        localStorage.setItem('lc5_balances', JSON.stringify(balances));
      }

      // Reconstrucción del desglose de Capital Terminal/Efectivo si no existe y no hay capital previo
      if ((typeof balances.capitalTerminal === 'undefined' || typeof balances.capitalEfectivo === 'undefined') && !balances.capital) {
        balances.capitalTerminal = 0;
        balances.capitalEfectivo = 0;
        const historical = DB.get('historical_logs_by_date', {}) || {};
        Object.keys(historical).forEach(dateStr => {
          const logsList = historical[dateStr] || [];
          if (Array.isArray(logsList)) {
            logsList.forEach(log => {
              if (log) {
                if (log.category === 'CAPITAL_TERMINAL') {
                  balances.capitalTerminal += (log.amount || 0);
                } else if (log.category === 'CAPITAL_EFECTIVO') {
                  balances.capitalEfectivo += (log.amount || 0);
                }
              }
            });
          }
        });
        const sum = (balances.capitalTerminal || 0) + (balances.capitalEfectivo || 0);
        balances.capital = sum;
        dbCache['balances'] = balances;
        localStorage.setItem('lc5_balances', JSON.stringify(balances));
      }

      if (document.getElementById('dash-bal-yastas-terminal')) document.getElementById('dash-bal-yastas-terminal').innerText = fmt.format(balances.yastasTerminal || 0);
      if (document.getElementById('dash-bal-yastas-efectivo')) document.getElementById('dash-bal-yastas-efectivo').innerText = fmt.format(balances.yastasEfectivo || 0);
      document.getElementById('dash-bal-banorte').innerText = fmt.format(balances.banorte || 0);
      // Mercado Libre (Meli)
      const meliVal = balances.meli || 0;
      const meliBase = balances.meliBase || 0;
      const meliDiff = meliVal - meliBase;

      const meliTerminalEl = document.getElementById('dash-bal-meli-terminal');
      if (meliTerminalEl) meliTerminalEl.innerText = fmt.format(meliVal);

      const meliDiffEl = document.getElementById('dash-bal-meli-diff');
      if (meliDiffEl) {
        meliDiffEl.innerText = (meliDiff >= 0 ? '+' : '') + fmt.format(meliDiff);
        if (meliDiff === 0) {
          meliDiffEl.className = 'font-bold text-slate-700';
        } else if (meliDiff > 0) {
          meliDiffEl.className = 'font-bold text-emerald-600';
        } else {
          meliDiffEl.className = 'font-bold text-rose-600';
        }
      }
      document.getElementById('dash-bal-bbva').innerText = fmt.format(balances.bbva || 0);
      // T-Conecta saldos se muestran ahora en la barra azul operativa (no en la tarjeta)
      const balTransf = document.getElementById('dash-bal-transferencia');
      if (balTransf) {
        balTransf.innerText = fmt.format(balances.transferencia || 0);
      }

      // Calcular saldo de bóveda desde su propio inventario
      let bovedaTotal = 0;
      Object.keys(inventoryBoveda).forEach(denom => {
        bovedaTotal += parseInt(denom) * (inventoryBoveda[denom] || 0);
      });
      balances.boveda = bovedaTotal;
      document.getElementById('dash-bal-boveda').innerText = fmt.format(bovedaTotal);

      const balVales = document.getElementById('dash-bal-vales');
      if (balVales) balVales.innerText = fmt.format(balances.vales || 0);

      // Capital
      document.getElementById('dash-bal-capital').innerText = fmt.format(balances.capital || 0);

      // Calcular total del inventario físico en charola
      let inventarioTotalVal = 0;
      Object.keys(inventory).forEach(denom => {
        inventarioTotalVal += parseInt(denom) * (inventory[denom] || 0);
      });

      // Verificar alertas de bajo stock (Desactivado)
      const badge = document.getElementById('low-stock-badge');
      if (badge) {
        badge.classList.add('hidden');
      }

      // === DYNAMIC TOTAL OPERATIVO BAR ===
      const activeSrv = (document.getElementById('op-service') && document.getElementById('op-service').value) || 'yastas';
      const config = SERVICE_BAR_CONFIGS[activeSrv] || SERVICE_BAR_CONFIGS['yastas'];

      // El Encuadre Yastás es una herramienta exclusiva de Yastás
      const btnEncuadre = document.getElementById('btn-encuadre-yastas');
      if (btnEncuadre) btnEncuadre.classList.toggle('hidden', activeSrv !== 'yastas');
      // El Encuadre Meli es exclusivo de Mercado Libre
      const btnEncuadreMeli = document.getElementById('btn-encuadre-meli');
      if (btnEncuadreMeli) btnEncuadreMeli.classList.toggle('hidden', activeSrv !== 'meli');

      // Reset defaults for operator, equals, and label3 / operativo text classes
      const barOpEl = document.getElementById('dash-total-bar-operator');
      const barEqEl = document.getElementById('dash-total-bar-equals');
      if (barOpEl) barOpEl.innerText = '+';
      if (barEqEl) barEqEl.innerText = '=';

      const label3El = document.getElementById('dash-total-bar-label3');
      if (label3El) label3El.className = "text-[9px] font-bold text-yellow-300 uppercase tracking-wider block";

      const totalEl = document.getElementById('dash-total-operativo');
      if (totalEl) totalEl.className = "text-xl font-black text-yellow-300";

      const barOpRetiroEl = document.getElementById('dash-total-bar-operator-retiro');
      if (barOpRetiroEl) barOpRetiroEl.innerText = '-';

      const labelRetiroEl = document.getElementById('dash-total-bar-label-retiro');
      if (labelRetiroEl) labelRetiroEl.innerText = 'Retiros';

      // Update Title & Desc
      document.getElementById('dash-total-bar-title').innerText = config.title;
      if (activeSrv === 'tconecta') {
        const tconTermVal = fmt.format(balances.tconectaTerminal || 0);
        const banamexVal = fmt.format(balances.banamex || 0);
        document.getElementById('dash-total-bar-desc').innerText = `Disponible Terminal: ${tconTermVal}  |  Saldo Banamex: ${banamexVal}`;
      } else if (activeSrv === 'meli') {
        const nowMeli = new Date();
        const todayMeliStr = `${nowMeli.getFullYear()}-${String(nowMeli.getMonth() + 1).padStart(2, '0')}-${String(nowMeli.getDate()).padStart(2, '0')}`;
        const gananciaDiaVal = Math.round((((balances.meliGananciaFecha && balances.meliGananciaFecha !== todayMeliStr)
          ? 0
          : (balances.meliGananciaDia || 0)) + (balances.meliGbmFecha === todayMeliStr ? (balances.meliGbmDia || 0) : 0)) * 100) / 100;
        document.getElementById('dash-total-bar-desc').innerHTML = `<span onclick="consultarGananciasMeliApi(false)" title="Clic para actualizar ganancia en vivo desde Mercado Pago" class="inline-flex items-center gap-1.5 mt-1 px-2.5 py-0.5 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold text-xs border border-amber-700/30 dark:border-amber-400/50 shadow-sm cursor-pointer hover:bg-amber-50 dark:hover:bg-slate-800 transition">✨ Ganancia del día: <strong class="text-emerald-700 dark:text-emerald-400 font-black">+${fmt.format(gananciaDiaVal)}</strong></span>`;
        if (!window._meliFirstApiFetched && typeof consultarGananciasMeliApi === 'function') {
          window._meliFirstApiFetched = true;
          setTimeout(() => { consultarGananciasMeliApi(true); consultarRendimientosGbm(); }, 200);
        }
      } else {
        document.getElementById('dash-total-bar-desc').innerText = config.desc;
      }

      // Update Labels
      document.getElementById('dash-total-bar-label1').innerText = config.label1;
      document.getElementById('dash-total-bar-label2').innerText = config.label2;
      document.getElementById('dash-total-bar-label3').innerText = config.label3;

      // Get today's movements for this service
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const todayStr = `${year}-${month}-${day}`;
      
      const dateLogs = DB.get('logs', []) || [];

      let todayMovements = 0;
      dateLogs.forEach(log => {
        if (!log || !log.category) return;
        const cat = log.category.toUpperCase();
        const target = activeSrv.toUpperCase();
        if (target === 'YASTAS') {
          // Para Yastas se maneja por separado (Charola + Terminal)
        } else {
          if (cat === target || cat.endsWith(`_${target}`) || cat.startsWith(`${target}_`)) {
            todayMovements += log.amount;
          }
        }
      });

      // Reset additional columns visibility by default
      const opRetiro = document.getElementById('dash-total-bar-operator-retiro');
      const colRetiro = document.getElementById('dash-total-col-retiro');
      if (opRetiro) opRetiro.classList.add('hidden');
      if (colRetiro) colRetiro.classList.add('hidden');

      if (activeSrv === 'yastas') {
        const yastasEfectivoVal = inventarioTotalVal > 0 ? inventarioTotalVal : (balances.yastasEfectivo || 0);
        const terminalVal = balances.yastasTerminal || 0;
        const getnetVal = balances.yastasGetnet || 0;
        const totalOperativo = yastasEfectivoVal + terminalVal + getnetVal;

        const totalEl = document.getElementById('dash-total-operativo');
        if (totalEl) totalEl.className = "text-xl font-black text-yellow-300";

        // Mostrar elementos de la barra
        const col1 = document.getElementById('dash-total-col1');
        const col2 = document.getElementById('dash-total-col2');
        const op = document.getElementById('dash-total-bar-operator');
        const eq = document.getElementById('dash-total-bar-equals');
        const opRetiro = document.getElementById('dash-total-bar-operator-retiro');
        const colRetiro = document.getElementById('dash-total-col-retiro');
        if (col1) col1.classList.remove('hidden');
        if (col2) col2.classList.remove('hidden');
        if (op) op.classList.remove('hidden');
        if (eq) eq.classList.remove('hidden');
        if (opRetiro) opRetiro.classList.remove('hidden');
        if (colRetiro) colRetiro.classList.remove('hidden');

        const labelRetiro = document.getElementById('dash-total-bar-label-retiro');
        if (labelRetiro) labelRetiro.innerText = 'Getnet';

        document.getElementById('dash-total-charola').innerText = fmt.format(yastasEfectivoVal);
        document.getElementById('dash-total-terminal').innerText = fmt.format(terminalVal);
        const totalRetiroEl = document.getElementById('dash-total-retiro');
        if (totalRetiroEl) totalRetiroEl.innerText = fmt.format(getnetVal);
        document.getElementById('dash-total-operativo').innerText = fmt.format(totalOperativo);
        document.getElementById('dash-total-bar-operator').innerText = '+';
        if (opRetiro) opRetiro.innerText = '+';
      } else if (activeSrv === 'capital') {
        // Calcular retiros de capital de hoy
        let todayCapitalRetiros = 0;
        dateLogs.forEach(log => {
          if (log && log.category === 'CAPITAL_RETIRO') {
            todayCapitalRetiros += Math.abs(log.amount || 0);
          }
        });

        const capEfectivo = balances.capitalEfectivo || 0;
        const capTerminal = balances.capitalTerminal || 0;
        const capTotal = capEfectivo + capTerminal;
        balances.capital = capTotal;

        const totalEl = document.getElementById('dash-total-operativo');
        if (totalEl) totalEl.className = "text-xl font-black text-yellow-300";

        // Mostrar elementos de la barra
        const col1 = document.getElementById('dash-total-col1');
        const col2 = document.getElementById('dash-total-col2');
        const op = document.getElementById('dash-total-bar-operator');
        const eq = document.getElementById('dash-total-bar-equals');
        if (col1) col1.classList.remove('hidden');
        if (col2) col2.classList.remove('hidden');
        if (op) op.classList.remove('hidden');
        if (eq) eq.classList.remove('hidden');

        if (opRetiro) opRetiro.classList.remove('hidden');
        if (colRetiro) colRetiro.classList.remove('hidden');

        const capEfectivoGross = capEfectivo + todayCapitalRetiros;

        document.getElementById('dash-total-charola').innerText = fmt.format(capEfectivoGross);
        document.getElementById('dash-total-terminal').innerText = fmt.format(capTerminal);
        const totalRetiroEl = document.getElementById('dash-total-retiro');
        if (totalRetiroEl) totalRetiroEl.innerText = fmt.format(todayCapitalRetiros);
        
        document.getElementById('dash-total-operativo').innerText = fmt.format(capTotal);
        document.getElementById('dash-total-bar-operator').innerText = '+';
      } else if (activeSrv === 'meli') {
        const meliVal = balances.meli || 0;
        const meliBase = balances.meliBase || 0;
        const meliDiff = meliVal - meliBase;

        // Mostrar elementos de la barra
        const col1 = document.getElementById('dash-total-col1');
        const col2 = document.getElementById('dash-total-col2');
        const op = document.getElementById('dash-total-bar-operator');
        const eq = document.getElementById('dash-total-bar-equals');
        if (col1) col1.classList.remove('hidden');
        if (col2) col2.classList.remove('hidden');
        if (op) op.classList.remove('hidden');
        if (eq) eq.classList.remove('hidden');

        document.getElementById('dash-total-charola').innerText = fmt.format(meliVal);
        document.getElementById('dash-total-terminal').innerText = fmt.format(meliBase);
        
        const totalEl = document.getElementById('dash-total-operativo');
        const operatorEl = document.getElementById('dash-total-bar-operator');
        if (operatorEl) operatorEl.innerText = '-';
        
        if (totalEl) {
          if (meliDiff === 0) {
            totalEl.innerText = "✅ Cuadrado: $0.00";
            totalEl.className = "text-xl font-black text-white";
          } else if (meliDiff > 0) {
            totalEl.innerText = `🟢 Sobrante: +${fmt.format(meliDiff)}`;
            totalEl.className = "text-xl font-black text-emerald-200";
          } else {
            totalEl.innerText = `🔴 Faltante: -${fmt.format(Math.abs(meliDiff))}`;
            totalEl.className = "text-xl font-black text-rose-200";
          }
        }
      } else if (activeSrv === 'bbva') {
        // BBVA: Solo mostrar retiros realizados en el día, ocultando columnas inicial/flujo
        let totalRetiros = 0;
        dateLogs.forEach(log => {
          if (!log || !log.category) return;
          if (log.category.toUpperCase() === 'BBVA' && log.amount < 0) {
            totalRetiros += Math.abs(log.amount);
          }
        });

        // Asegurarnos de que el texto de operativo restablece su clase
        const totalEl = document.getElementById('dash-total-operativo');
        if (totalEl) totalEl.className = "text-xl font-black text-yellow-300";

        // Ocultar elementos de la barra para BBVA
        const col1 = document.getElementById('dash-total-col1');
        const col2 = document.getElementById('dash-total-col2');
        const op = document.getElementById('dash-total-bar-operator');
        const eq = document.getElementById('dash-total-bar-equals');
        if (col1) col1.classList.add('hidden');
        if (col2) col2.classList.add('hidden');
        if (op) op.classList.add('hidden');
        if (eq) eq.classList.add('hidden');

        document.getElementById('dash-total-charola').innerText = fmt.format(0);
        document.getElementById('dash-total-terminal').innerText = fmt.format(totalRetiros);
        document.getElementById('dash-total-operativo').innerText = fmt.format(totalRetiros);
        document.getElementById('dash-total-bar-operator').innerText = '+';
      } else if (activeSrv === 'caja') {
        // Bóveda (Caja):
        // Ingreso Agregado = Saldo Inicial + Depósitos a Bóveda
        // Retiros = Retiros de Bóveda a Caja
        // Bóveda Total = Ingreso Agregado - Retiros
        let totalDepositsToBoveda = 0;
        let totalWithdrawalsFromBoveda = 0;
        
        dateLogs.forEach(log => {
          if (!log || !log.category) return;
          if (log.category.toUpperCase() === 'CAJA') {
            if (log.amount < 0) {
              totalDepositsToBoveda += Math.abs(log.amount);
            } else {
              totalWithdrawalsFromBoveda += log.amount;
            }
          }
        });

        const currentBoveda = balances.boveda || 0;
        const startingBoveda = currentBoveda - totalDepositsToBoveda + totalWithdrawalsFromBoveda;
        const ingresoAgregado = startingBoveda + totalDepositsToBoveda;
        const retiros = totalWithdrawalsFromBoveda;

        // Asegurarnos de que el texto de operativo restablece su clase
        const totalEl = document.getElementById('dash-total-operativo');
        if (totalEl) totalEl.className = "text-xl font-black text-yellow-300";

        // Mostrar elementos de la barra
        const col1 = document.getElementById('dash-total-col1');
        const col2 = document.getElementById('dash-total-col2');
        const op = document.getElementById('dash-total-bar-operator');
        const eq = document.getElementById('dash-total-bar-equals');
        if (col1) col1.classList.remove('hidden');
        if (col2) col2.classList.remove('hidden');
        if (op) op.classList.remove('hidden');
        if (eq) eq.classList.remove('hidden');

        document.getElementById('dash-total-charola').innerText = fmt.format(ingresoAgregado);
        document.getElementById('dash-total-terminal').innerText = fmt.format(retiros);
        document.getElementById('dash-total-operativo').innerText = fmt.format(currentBoveda);
        const operatorEl = document.getElementById('dash-total-bar-operator');
        if (operatorEl) operatorEl.innerText = '-';
      } else if (activeSrv === 'tconecta') {
        // T-Conecta: Recarga Efectivo + T-Conecta Retiro = Entradas Banamex; T-Conecta Recarga (Terminal) Informativo
        let recargaEfectivo = 0;
        let tconectaRecarga = 0;
        let tconectaRetiro = 0;

        dateLogs.forEach(log => {
          if (!log || !log.category) return;
          const cat = log.category.toUpperCase();
          if (cat === 'TCONECTA_RECARGA_EFECTIVO') {
            recargaEfectivo += log.amount;
          } else if (cat === 'TCONECTA_RECARGA_TARJETA') {
            tconectaRecarga += log.amount;
          } else if (cat === 'TCONECTA_RETIRO') {
            tconectaRetiro += Math.abs(log.amount);
          }
        });

        const totalBanamexTConecta = recargaEfectivo + tconectaRetiro;

        // Configurar títulos de las columnas
        const label1El = document.getElementById('dash-total-bar-label1');
        const label2El = document.getElementById('dash-total-bar-label2');
        const label3El = document.getElementById('dash-total-bar-label3');
        const labelRetiro = document.getElementById('dash-total-bar-label-retiro');

        if (label1El) label1El.innerText = "Recarga Efectivo";
        if (label2El) label2El.innerText = "Recarga Terminal (Info)";
        if (labelRetiro) labelRetiro.innerText = "T-Conecta Retiro";
        if (label3El) {
          label3El.innerText = "Entradas Banamex";
          label3El.className = "text-[9px] font-bold text-yellow-300 uppercase tracking-wider block";
        }

        const totalEl = document.getElementById('dash-total-operativo');
        if (totalEl) totalEl.className = "text-xl font-black text-yellow-300";

        // Mostrar elementos de la barra
        const col1 = document.getElementById('dash-total-col1');
        const col2 = document.getElementById('dash-total-col2');
        const op = document.getElementById('dash-total-bar-operator');
        const eq = document.getElementById('dash-total-bar-equals');
        const opRetiro = document.getElementById('dash-total-bar-operator-retiro');
        const colRetiro = document.getElementById('dash-total-col-retiro');

        if (col1) col1.classList.remove('hidden');
        if (col2) col2.classList.remove('hidden');
        if (op) op.classList.remove('hidden');
        if (eq) eq.classList.remove('hidden');
        if (opRetiro) opRetiro.classList.remove('hidden');
        if (colRetiro) colRetiro.classList.remove('hidden');

        document.getElementById('dash-total-charola').innerText = fmt.format(recargaEfectivo);
        document.getElementById('dash-total-terminal').innerText = fmt.format(tconectaRecarga);
        const totalRetiroEl = document.getElementById('dash-total-retiro');
        if (totalRetiroEl) totalRetiroEl.innerText = fmt.format(tconectaRetiro);
        document.getElementById('dash-total-operativo').innerText = fmt.format(totalBanamexTConecta);

        if (op) op.innerText = '|';
        if (opRetiro) opRetiro.innerText = '+';
        if (eq) eq.innerText = '=';
      } else if (activeSrv === 'vales') {
        // Vales es una sola sumatoria acumulada del día -- sin desglose de "inicial + flujo",
        // a diferencia de los demás servicios (aquí no existe un saldo "previo" legítimo).
        const totalEl = document.getElementById('dash-total-operativo');
        if (totalEl) totalEl.className = "text-xl font-black text-yellow-300";

        const col1 = document.getElementById('dash-total-col1');
        const col2 = document.getElementById('dash-total-col2');
        const op = document.getElementById('dash-total-bar-operator');
        const eq = document.getElementById('dash-total-bar-equals');
        if (col1) col1.classList.add('hidden');
        if (col2) col2.classList.add('hidden');
        if (op) op.classList.add('hidden');
        if (eq) eq.classList.add('hidden');

        document.getElementById('dash-total-operativo').innerText = fmt.format(balances.vales || 0);
      } else {
        const totalVal = balances[activeSrv] || 0;
        const flujoVal = todayMovements;
        const inicialVal = totalVal - flujoVal;

        // Asegurarnos de que el texto de operativo restablece su clase
        const totalEl = document.getElementById('dash-total-operativo');
        if (totalEl) totalEl.className = "text-xl font-black text-yellow-300";

        // Mostrar elementos de la barra
        const col1 = document.getElementById('dash-total-col1');
        const col2 = document.getElementById('dash-total-col2');
        const op = document.getElementById('dash-total-bar-operator');
        const eq = document.getElementById('dash-total-bar-equals');
        if (col1) col1.classList.remove('hidden');
        if (col2) col2.classList.remove('hidden');
        if (op) op.classList.remove('hidden');
        if (eq) eq.classList.remove('hidden');

        document.getElementById('dash-total-charola').innerText = fmt.format(inicialVal);
        document.getElementById('dash-total-terminal').innerText = formatSignedCurrency(flujoVal);
        document.getElementById('dash-total-operativo').innerText = fmt.format(totalVal);
        document.getElementById('dash-total-bar-operator').innerText = '+';
      }

      // Update Gradient
      const container = document.getElementById('dash-total-bar-container');
      if (container) {
        // Remove all possible gradients
        const allGradients = [];
        Object.values(SERVICE_BAR_CONFIGS).forEach(cfg => {
          allGradients.push(...cfg.gradient);
        });
        container.classList.remove(...allGradients);
        container.classList.add(...config.gradient);
      }

      // Mostrar/ocultar los detalles de Charola + Terminal del totalizador bar
      const detailsContainer = document.getElementById('dash-total-bar-details');
      const barContainer = document.getElementById('dash-total-bar-container');
      if (detailsContainer) {
        if (activeSrv === 'cambio') {
          detailsContainer.classList.add('hidden');
          if (barContainer) {
            barContainer.classList.remove('justify-between');
            barContainer.classList.add('justify-center');
          }
        } else {
          detailsContainer.classList.remove('hidden');
          if (barContainer) {
            barContainer.classList.remove('justify-center');
            barContainer.classList.add('justify-between');
          }
        }
      }

      // Actualizar visualmente los últimos 5 movimientos del servicio activo
      actualizarUltimosMovimientos();
    }

    // === INICIO Y CIERRE DE TURNO ===
    async function intentarIniciarTurno() {
      // Rehidratación asíncrona obligatoria desde Supabase para garantizar Fuente Única de Verdad
      if (supabaseClient) {
        try {
          const { data: stData } = await supabaseClient.from('caja_state').select('*').eq('id', 'main').maybeSingle();
          if (stData) {
            const remoteState = {
              session_active: !!stData.session_active,
              opened_date: stData.opened_date,
              opened_time: stData.opened_time,
              operator: stData.operator,
              precarga_completada: !!stData.precarga_completada,
              precarga_data: stData.precarga_data || null
            };
            dbCache['state'] = remoteState;
            localStorage.setItem('lc5_state', JSON.stringify(remoteState));
          }
          const { data: balData } = await supabaseClient.from('caja_balances').select('*').eq('id', 'main').maybeSingle();
          if (balData) {
            const remoteData = balData.data || {};
            const currentBal = DB.get('balances', {});
            const updatedBal = {
              ...currentBal,
              ...remoteData,
              banorte: remoteData.banorte !== undefined ? remoteData.banorte : (parseFloat(balData.banorte) || 0),
              meli: remoteData.meli !== undefined ? remoteData.meli : (parseFloat(balData.meli) || 0),
              meliBase: remoteData.meliBase !== undefined ? remoteData.meliBase : (parseFloat(balData.meli_base) || 0),
              tconectaTerminal: remoteData.tconectaTerminal !== undefined ? remoteData.tconectaTerminal : (parseFloat(balData.tconecta_terminal) || 0),
              banamex: remoteData.banamex !== undefined ? remoteData.banamex : (parseFloat(balData.banamex) || 0)
            };
            dbCache['balances'] = updatedBal;
            localStorage.setItem('lc5_balances', JSON.stringify(updatedBal));
            fijarBalancesNube(balancesDesdeFila(balData), balData.updated_at);
          }
        } catch (e) {
          console.warn("[intentarIniciarTurno] Error al rehidratar desde Supabase:", e);
        }
      }

      const currentState = DB.get('state', {});
      if (sessionActive || currentState.session_active) {
        mostrarToast("Ya existe un turno activo en el sistema. Redirigiendo al tablero...", "info");
        sessionActive = true;
        activeOperator = currentState.operator || "Turno Activo";
        refrescarPantallas();
        return;
      }

      const startingYastas = parseFloat(document.getElementById('apertura-yastas').value);

      if (isNaN(startingYastas) || startingYastas < 0) {
        mostrarToast("Ingrese un saldo inicial para la terminal Yastas.", "error");
        return;
      }

      let startingCashSum = 0;
      const inputs = document.querySelectorAll('.denom-input-field[id^="apertura-"]');
      const startingInventory = {};

      inputs.forEach(inp => {
        const denom = parseFloat(inp.getAttribute('data-denom'));
        const cant = parseInt(inp.value) || 0;
        startingCashSum += denom * cant;
        startingInventory[denom] = cant;
      });

      if (startingCashSum <= 0) {
        mostrarToast("Declare las piezas físicas iniciales en la charola.", "error");
        return;
      }

      const operatorName = "Turno Activo";

      // Configurar inventario inicial de la charola (conteo físico: se escribe exacto, no como diferencia)
      marcarPiezasAbsolutas('inventory');
      DB.set('inventory', startingInventory);
      // NOTA: inventoryBoveda NO se resetea — persiste entre turnos
      
      const balances = DB.get('balances', {});
      const carryOverBanorte = balances.banorte || 0;
      const carryOverMeli = balances.meli || 0;
      const carryOverMeliBase = balances.meliBase || 0;
      const carryOverTconectaTerminal = balances.tconectaTerminal || 0;
      const carryOverBanamex = balances.banamex || 0;

      // Yastas: terminal declarada en apertura; efectivo = suma del efectivo físico inicial
      balances.yastasTerminal = startingYastas; 
      balances.yastasEfectivo = startingCashSum;
      
      // Plataformas persistentes (NO se borran al abrir turno)
      balances.banorte = carryOverBanorte; 
      balances.meli = carryOverMeli; 
      balances.meliBase = carryOverMeliBase;
      balances.tconectaTerminal = carryOverTconectaTerminal;
      balances.banamex = carryOverBanamex;
      
      // Restablecer flujos diarios (BBVA, T-Conecta recargas/retiros, Transferencias, Capital, Vales)
      balances.tconecta = 0;
      balances.transferencia = 0;
      balances.bbva = 0;
      balances.capital = 0;
      balances.capitalTerminal = 0;
      balances.capitalEfectivo = 0;
      balances.vales = 0;
      balances.yastasGetnet = 0;
      balances.meliGananciaDia = 0;

      DB.set('balances', balances);

      // Restablecer logs de sesión activa
      DB.set('logs', []);

      // Obtener fecha de hoy
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const todayStr = `${year}-${month}-${day}`;

      // Guardar el estado con fecha y hora de apertura
      const timeStr = now.toLocaleTimeString();
      const newState = { 
        session_active: true, 
        operator: operatorName, 
        opened_date: todayStr,
        opened_time: timeStr
      };
      DB.set('state', newState);
      sessionActive = true;
      activeOperator = operatorName;

      if (typeof syncToSupabase === 'function') {
        await syncToSupabase('balances', balances);
        await syncToSupabase('inventory', startingInventory);
        await syncToSupabase('state', newState);
      }

      // Capturar observación de apertura
      const obsInput = document.getElementById('apertura-observacion');
      const obsText = obsInput ? obsInput.value.trim() : '';
      const extraDetails = obsText ? ` | Obs: ${obsText}` : '';

      registrarMovimientoBitacora("Apertura", "Apertura", startingCashSum, `Inicio de turno. Efectivo base: ${fmt.format(startingCashSum)}. Yastas: ${fmt.format(startingYastas)}${extraDetails}`, startingInventory);

      if (obsInput) {
        obsInput.value = '';
        const container = document.getElementById('apertura-obs-container');
        if (container) container.classList.add('hidden');
      }

      mostrarToast("Turno iniciado.", "success");
      refrescarPantallas();
    }

    function cerrarTurno() {
      if (!sessionActive) return;
      
      // Asegurarnos de salir de la vista de reporte histórico al intentar cerrar el turno activo
      const filtroFecha = document.getElementById('filtro-fecha');
      if (filtroFecha) {
        const state = DB.get('state', {});
        let targetDate = '';
        if (state.apertura_date) {
          targetDate = state.apertura_date;
        } else {
          const now = new Date();
          const year = now.getFullYear();
          const month = String(now.getMonth() + 1).padStart(2, '0');
          const day = String(now.getDate()).padStart(2, '0');
          targetDate = `${year}-${month}-${day}`;
        }
        filtroFecha.value = targetDate;
      }

      viendoHistoricoCierre = false;
      restaurarCierreModoInteractivo();

      const banner = document.getElementById('cierre-historico-banner');
      if (banner) banner.classList.add('hidden');
      
      // Limpiar inputs del conteo a ceros
      const pzIds = ['1000', '500', '200', '100', '50', '20', '10', '5', '2', '1', '05'];
      pzIds.forEach(id => {
        const input = document.getElementById(`cierre-pz-${id}`);
        if (input) input.value = '';
      });
      
      // Obtener balances esperados
      const balances = DB.get('balances', {});
      const expectedCajon = balances.yastasEfectivo || 0;
      const expectedBoveda = balances.boveda || 0;
      const expectedTotal = expectedCajon + expectedBoveda;
      
      // Transicionar a la pantalla completa de cierre
      mostrarSubvista('cierre');
      
      // Calcular e inicializar
      calcularTotalCierre();
    }

    // === CONFIGURACIÓN DE OPERACIÓN ===
    function setOpType(type) {
      const srv = document.getElementById('op-service').value;
      const meliModoInput = document.getElementById('op-modo-meli-val');
      const meliModo = meliModoInput ? meliModoInput.value : 'tienda';

      if (srv !== 'yastas' && (type === 'redeposito' || type === 'recarga')) {
        return;
      }

      if (srv === 'bbva' && type === 'ingreso') {
        mostrarToast("Solo se pueden hacer retiros de BBVA.", "warning");
        return; // Prevent changing to ingreso for BBVA
      }
      if (srv === 'meli' && meliModo === 'negocio' && type === 'salida') {
        mostrarToast("Solo se pueden hacer ingresos en Meli Terminal.", "warning");
        return;
      }

      currentOpType = type;
      const tabIngreso = document.getElementById('tab-ingreso');
      const tabSalida = document.getElementById('tab-salida');
      const tabRedeposito = document.getElementById('tab-redeposito');
      const tabRecarga = document.getElementById('tab-recarga');
      
      const allTabs = [tabIngreso, tabSalida, tabRedeposito, tabRecarga];
      allTabs.forEach(tab => {
        if (!tab) return;
        tab.classList.remove('border-emerald-500', 'text-emerald-600', 'bg-emerald-50/20',
                             'border-rose-500', 'text-rose-600', 'bg-rose-50/20',
                             'border-indigo-500', 'text-indigo-600', 'bg-indigo-50/20',
                             'border-teal-500', 'text-teal-600', 'bg-teal-50/20');
        tab.classList.add('border-transparent', 'text-slate-400', 'hover:text-slate-600', 'hover:bg-slate-50/50');
      });

      if (type === 'ingreso') {
        tabIngreso.classList.remove('border-transparent', 'text-slate-400');
        tabIngreso.classList.add('border-emerald-500', 'text-emerald-600', 'bg-emerald-50/20');
        document.getElementById('btn-procesar-operacion').className = "w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3.5 px-4 rounded-xl text-sm transition shadow-md shadow-emerald-100 flex items-center justify-center gap-2";
      } else if (type === 'salida') {
        tabSalida.classList.remove('border-transparent', 'text-slate-400');
        tabSalida.classList.add('border-rose-500', 'text-rose-600', 'bg-rose-50/20');
        document.getElementById('btn-procesar-operacion').className = "w-full bg-rose-500 hover:bg-rose-600 text-white font-bold py-3.5 px-4 rounded-xl text-sm transition shadow-md shadow-rose-100 flex items-center justify-center gap-2";
      } else if (type === 'redeposito') {
        tabRedeposito.classList.remove('border-transparent', 'text-slate-400');
        tabRedeposito.classList.add('border-indigo-500', 'text-indigo-600', 'bg-indigo-50/20');
        document.getElementById('btn-procesar-operacion').className = "w-full bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-3.5 px-4 rounded-xl text-sm transition shadow-md shadow-indigo-100 flex items-center justify-center gap-2";
      } else if (type === 'recarga') {
        if (tabRecarga) {
          tabRecarga.classList.remove('border-transparent', 'text-slate-400');
          tabRecarga.classList.add('border-teal-500', 'text-teal-600', 'bg-teal-50/20');
        }
        document.getElementById('btn-procesar-operacion').className = "w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3.5 px-4 rounded-xl text-sm transition shadow-md shadow-teal-100 flex items-center justify-center gap-2";
      }
      actualizarFormularioOperacion();
    }

    function actualizarFormularioOperacion() {
      limpiarDesglose(true);
      setCambioModo('sugerido');
      setRetiroModo(currentModoRetiro);
      const srv = document.getElementById('op-service').value;
      const panelOrigen = document.getElementById('panel-origen-efectivo');
      const panelManual = document.getElementById('panel-monto-manual');
      const panelConceptoTransferencia = document.getElementById('panel-concepto-transferencia');
      const panelMotivoCapital = document.getElementById('panel-motivo-capital');
      const panelUbicacionBoveda = document.getElementById('panel-ubicacion-boveda');
      const labelManual = document.getElementById('label-monto-manual');
      const descManual = document.getElementById('desc-monto-manual');
      const tabIngreso = document.getElementById('tab-ingreso');
      const tabSalida = document.getElementById('tab-salida');
      const tabRedeposito = document.getElementById('tab-redeposito');
      const tabRecarga = document.getElementById('tab-recarga');

      // Default: show basic tabs, hide special ones
      tabIngreso.classList.remove('hidden');
      tabSalida.classList.remove('hidden');
      tabRedeposito.classList.add('hidden');
      if (tabRecarga) tabRecarga.classList.add('hidden');



      const meliModoInput = document.getElementById('op-modo-meli-val');
      const meliModo = meliModoInput ? meliModoInput.value : 'tienda';

      if (srv === 'yastas') {
        tabRedeposito.classList.remove('hidden');
        if (tabRecarga) tabRecarga.classList.remove('hidden');
        tabIngreso.innerHTML = `<i data-lucide="plus-circle" class="w-4.5 h-4.5 inline mr-1 mb-0.5"></i> Depósito (+)`;
        tabSalida.innerHTML = `<i data-lucide="minus-circle" class="w-4.5 h-4.5 inline mr-1 mb-0.5"></i> Retiro (-)`;
      } else if (srv === 'bbva') {
        tabIngreso.classList.add('hidden'); // Ocultar pestaña de Ingreso para BBVA
        tabSalida.innerHTML = `<i data-lucide="minus-circle" class="w-4.5 h-4.5 inline mr-1 mb-0.5"></i> Retiro (-)`;
        
        // Forzar a salida si estaba en ingreso u otras pestañas no válidas
        if (currentOpType === 'ingreso' || currentOpType === 'redeposito' || currentOpType === 'recarga') {
          currentOpType = 'salida';
          tabSalida.className = "flex-1 py-4 text-center font-bold text-sm tracking-wider uppercase transition border-b-2 border-rose-500 text-rose-600 bg-rose-50/20";
          document.getElementById('btn-procesar-operacion').className = "w-full bg-rose-500 hover:bg-rose-600 text-white font-bold py-3.5 px-4 rounded-xl text-sm transition shadow-md shadow-rose-100 flex items-center justify-center gap-2";
        }
      } else if (srv === 'meli' && meliModo === 'negocio') {
        tabSalida.classList.add('hidden'); // Ocultar pestaña de Salida para Meli Terminal
        tabIngreso.innerHTML = `<i data-lucide="plus-circle" class="w-4.5 h-4.5 inline mr-1 mb-0.5"></i> Ingreso (+)`;
        
        // Forzar a ingreso si estaba en salida o especial
        if (currentOpType === 'salida' || currentOpType === 'redeposito' || currentOpType === 'recarga') {
          currentOpType = 'ingreso';
          tabIngreso.className = "flex-1 py-4 text-center font-bold text-sm tracking-wider uppercase transition border-b-2 border-emerald-500 text-emerald-600 bg-emerald-50/20";
          document.getElementById('btn-procesar-operacion').className = "w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3.5 px-4 rounded-xl text-sm transition shadow-md shadow-emerald-100 flex items-center justify-center gap-2";
        }
      } else if (srv === 'vales') {
        tabSalida.classList.add('hidden'); // Vales solo maneja Ingreso, no hay retiro
        tabRedeposito.classList.add('hidden');
        if (tabRecarga) tabRecarga.classList.add('hidden');
        tabIngreso.innerHTML = `<i data-lucide="plus-circle" class="w-4.5 h-4.5 inline mr-1 mb-0.5"></i> Vale Recibido (+)`;

        // Forzar a ingreso si estaba en salida o especial
        if (currentOpType === 'salida' || currentOpType === 'redeposito' || currentOpType === 'recarga') {
          currentOpType = 'ingreso';
          tabIngreso.className = "flex-1 py-4 text-center font-bold text-sm tracking-wider uppercase transition border-b-2 border-emerald-500 text-emerald-600 bg-emerald-50/20";
          document.getElementById('btn-procesar-operacion').className = "w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3.5 px-4 rounded-xl text-sm transition shadow-md shadow-emerald-100 flex items-center justify-center gap-2";
        }
      } else {
        // Otros servicios (T-Conecta, Banorte, etc.): Ocultar 100% garantizado Re-depósito y Recarga de Yastas
        tabRedeposito.classList.add('hidden');
        if (tabRecarga) tabRecarga.classList.add('hidden');

        tabIngreso.innerHTML = srv === 'tconecta'
          ? `<i data-lucide="plus-circle" class="w-4.5 h-4.5 inline mr-1 mb-0.5"></i> Recarga Telefónica (+)`
          : `<i data-lucide="plus-circle" class="w-4.5 h-4.5 inline mr-1 mb-0.5"></i> Ingreso (+)`;
        tabSalida.innerHTML = srv === 'tconecta'
          ? `<i data-lucide="minus-circle" class="w-4.5 h-4.5 inline mr-1 mb-0.5"></i> Retiro de Efectivo (-)`
          : srv === 'meli'
            ? `<i data-lucide="minus-circle" class="w-4.5 h-4.5 inline mr-1 mb-0.5"></i> Retiro (-)`
            : `<i data-lucide="minus-circle" class="w-4.5 h-4.5 inline mr-1 mb-0.5"></i> Salida (-)`;
        
        // Forzar a ingreso si estaba en redeposito o recarga
        if (currentOpType === 'redeposito' || currentOpType === 'recarga') {
          currentOpType = 'ingreso';
          tabIngreso.className = "flex-1 py-4 text-center font-bold text-sm tracking-wider uppercase transition border-b-2 border-emerald-500 text-emerald-600 bg-emerald-50/20";
          document.getElementById('btn-procesar-operacion').className = "w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3.5 px-4 rounded-xl text-sm transition shadow-md shadow-emerald-100 flex items-center justify-center gap-2";
        }
      }
      lucide.createIcons();

      // Reset titles and classes
      const charolaTituloEl = document.getElementById('dash-charola-titulo');
      if (charolaTituloEl) {
        charolaTituloEl.innerHTML = 'Charola de Efectivo (Ingresa Piezas)';
        charolaTituloEl.className = 'font-bold text-slate-800 dark:text-white text-sm uppercase tracking-wider';
      }

      // Reset all panels visibility
      panelOrigen.classList.remove('hidden');
      panelManual.classList.add('hidden');
      panelConceptoTransferencia.classList.add('hidden');
      panelMotivoCapital.classList.add('hidden');
      const panelNombreVale = document.getElementById('panel-nombre-vale');
      if (panelNombreVale) panelNombreVale.classList.add('hidden');
      panelUbicacionBoveda.classList.add('hidden');
      const panelMontoBoveda = document.getElementById('panel-monto-boveda');
      if (panelMontoBoveda) panelMontoBoveda.classList.add('hidden');
      const inputMontoBoveda = document.getElementById('op-monto-boveda');
      if (inputMontoBoveda) inputMontoBoveda.value = '';
      document.getElementById('panel-metodo-pago-banorte').classList.add('hidden');
      
      const inputDep = document.getElementById('op-cambio-deposito');
      if (inputDep) inputDep.value = '';
      document.getElementById('panel-modo-meli').classList.add('hidden');
      document.getElementById('panel-cambio-salida').classList.add('hidden');
      document.getElementById('panel-yastas-redeposito').classList.add('hidden');
      const panelRecarga = document.getElementById('panel-yastas-recarga');
      if (panelRecarga) panelRecarga.classList.add('hidden');
      document.getElementById('op-tabs-container').classList.remove('hidden');
      tabIngreso.disabled = false;
      tabIngreso.classList.remove('opacity-50', 'cursor-not-allowed');

      // Re-aplicar estilos visuales de pestañas y botón si no es BBVA
      if (srv !== 'bbva') {
        const btnProc = document.getElementById('btn-procesar-operacion');
        if (currentOpType === 'ingreso') {
          tabIngreso.className = "flex-1 py-4 text-center font-bold text-sm tracking-wider uppercase transition border-b-2 border-emerald-500 text-emerald-600 bg-emerald-50/20";
          tabSalida.className = "flex-1 py-4 text-center font-bold text-sm tracking-wider uppercase transition border-b-2 border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50/50";
          if (btnProc) btnProc.className = "w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3.5 px-4 rounded-xl text-sm transition shadow-md shadow-emerald-100 flex items-center justify-center gap-2";
        } else if (currentOpType === 'salida') {
          tabSalida.className = "flex-1 py-4 text-center font-bold text-sm tracking-wider uppercase transition border-b-2 border-rose-500 text-rose-600 bg-rose-50/20";
          tabIngreso.className = "flex-1 py-4 text-center font-bold text-sm tracking-wider uppercase transition border-b-2 border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50/50";
          if (btnProc) btnProc.className = "w-full bg-rose-500 hover:bg-rose-600 text-white font-bold py-3.5 px-4 rounded-xl text-sm transition shadow-md shadow-rose-100 flex items-center justify-center gap-2";
        }
        // La reasignación de className de arriba borra cualquier 'hidden' que ya tuviera la pestaña
        // (ej. Vales, que no debe mostrar Retiro). Se vuelve a ocultar aquí para esos servicios.
        if (srv === 'vales') {
          tabSalida.classList.add('hidden');
        }
      }

      if (srv === 'yastas') {
        if (currentOpType === 'redeposito') {
          panelOrigen.classList.add('hidden');
          document.getElementById('panel-yastas-redeposito').classList.remove('hidden');
          
          const charolaTituloEl = document.getElementById('dash-charola-titulo');
          if (charolaTituloEl) {
            charolaTituloEl.innerHTML = `💰 EFECTIVO DE RE-DEPÓSITO`;
            charolaTituloEl.className = 'font-black text-indigo-600 dark:text-indigo-400 text-sm uppercase tracking-wider';
          }
          lucide.createIcons();
          calcularDiferenciaRedeposito();
        } else if (currentOpType === 'recarga') {
          panelOrigen.classList.add('hidden');
          if (panelRecarga) panelRecarga.classList.remove('hidden');
          
          const recargaTituloSpan = document.getElementById('recarga-panel-titulo');
          if (recargaTituloSpan) recargaTituloSpan.innerText = 'Recarga Telefónica (Yastas)';
          
          const charolaTituloEl = document.getElementById('dash-charola-titulo');
          if (charolaTituloEl) {
            charolaTituloEl.innerHTML = `📱 RECARGA TELEFÓNICA`;
            charolaTituloEl.className = 'font-black text-teal-650 dark:text-teal-400 text-sm uppercase tracking-wider';
          }
          lucide.createIcons();
          
          const recargaMetodoVal = document.getElementById('op-metodo-recarga-val') ? document.getElementById('op-metodo-recarga-val').value : 'efectivo';
          setRecargaMetodo(recargaMetodoVal);
        }
      }

      if (srv === 'tconecta') {
        const panelRetiroCalc = document.getElementById('panel-calculadora-retiro');
        if (panelRetiroCalc) panelRetiroCalc.classList.add('hidden');

        if (currentOpType === 'ingreso') {
          panelOrigen.classList.add('hidden');
          if (panelRecarga) panelRecarga.classList.remove('hidden');
          
          const recargaTituloSpan = document.getElementById('recarga-panel-titulo');
          if (recargaTituloSpan) recargaTituloSpan.innerText = 'Recarga Telefónica (T-Conecta)';
          
          const charolaTituloEl = document.getElementById('dash-charola-titulo');
          if (charolaTituloEl) {
            charolaTituloEl.innerHTML = `📱 RECARGA TELEFÓNICA`;
            charolaTituloEl.className = 'font-black text-teal-600 dark:text-teal-400 text-sm uppercase tracking-wider';
          }
          lucide.createIcons();
          
          const recargaMetodoVal = document.getElementById('op-metodo-recarga-val') ? document.getElementById('op-metodo-recarga-val').value : 'efectivo';
          setRecargaMetodo(recargaMetodoVal);
        } else if (currentOpType === 'salida') {
          // Ocultar paneles de recarga y redepósito al retirar
          if (panelRecarga) panelRecarga.classList.add('hidden');
          const panelRedeposito = document.getElementById('panel-yastas-redeposito');
          if (panelRedeposito) panelRedeposito.classList.add('hidden');
          
          panelOrigen.classList.remove('hidden');
          
          const charolaTituloEl = document.getElementById('dash-charola-titulo');
          if (charolaTituloEl) {
            charolaTituloEl.innerHTML = `💸 RETIRO DE EFECTIVO (T-CONECTA)`;
            charolaTituloEl.className = 'font-black text-rose-600 dark:text-rose-400 text-sm uppercase tracking-wider';
          }
          lucide.createIcons();
          toggleCharolaInputs(false);
        }
      }

      if (srv === 'banorte') {
        panelOrigen.classList.add('hidden');
        panelManual.classList.remove('hidden');
        document.getElementById('op-monto-manual').value = "";
        labelManual.innerText = "Venta Electrónica (Terminal Banorte)";
        descManual.innerText = "Banorte no requiere desglose físico. Escriba el monto directamente en el campo.";
        
        // Si es depósito (Ingreso) de Banorte, elegir entre tarjeta y transferencia
        if (currentOpType === 'ingreso') {
          document.getElementById('panel-metodo-pago-banorte').classList.remove('hidden');
          setBanorteMetodo('terminal'); // default terminal
        }
        
        // Si es retiro (Salida) de Banorte, pedir motivo obligatoriamente
        if (currentOpType === 'salida') {
          panelMotivoCapital.classList.remove('hidden');
          document.getElementById('op-motivo-capital').value = "";
          document.getElementById('op-motivo-capital').placeholder = "Ej. Retiro por excedente, Traspaso a cuenta";
        }
      } else if (srv === 'transferencia') {
        panelOrigen.classList.add('hidden');
        panelManual.classList.remove('hidden');
        panelConceptoTransferencia.classList.remove('hidden');
        document.getElementById('op-monto-manual').value = "";
        document.getElementById('op-concepto-transferencia').value = "";
        labelManual.innerText = "Monto de la Transferencia";
        descManual.innerText = "Las transferencias no usan efectivo físico. Ingrese el monto de la transferencia.";
      } else if (srv === 'vales') {
        panelOrigen.classList.add('hidden');
        panelManual.classList.remove('hidden');
        const panelNombreVale = document.getElementById('panel-nombre-vale');
        if (panelNombreVale) panelNombreVale.classList.remove('hidden');
        document.getElementById('op-monto-manual').value = "";
        const inputNombreVale = document.getElementById('op-nombre-vale');
        if (inputNombreVale) inputNombreVale.value = "";
        labelManual.innerText = "Monto del Vale";
        descManual.innerText = "Vales no usan desglose físico de piezas. Ingrese el monto exacto recibido.";
      } else if (srv === 'meli') {
        if (currentOpType === 'salida') {
          document.getElementById('panel-modo-meli').classList.add('hidden');
          document.getElementById('op-modo-meli-val').value = 'tienda';
          const btnTienda = document.getElementById('btn-meli-tienda');
          const btnNegocio = document.getElementById('btn-meli-negocio');
          if (btnTienda) btnTienda.className = "py-2.5 px-3 rounded-lg border text-xs font-bold transition flex items-center justify-center gap-1.5 border-amber-500 text-amber-600 bg-amber-50";
          if (btnNegocio) btnNegocio.className = "py-2.5 px-3 rounded-lg border text-xs font-bold transition flex items-center justify-center gap-1.5 border-slate-200 text-slate-500 bg-white hover:bg-slate-50";
        } else {
          document.getElementById('panel-modo-meli').classList.remove('hidden');
        }

        const meliModo = document.getElementById('op-modo-meli-val').value;
        if (meliModo === 'tienda') {
          panelOrigen.classList.remove('hidden');
          panelManual.classList.add('hidden');
        } else {
          panelOrigen.classList.add('hidden');
          panelManual.classList.remove('hidden');
          document.getElementById('op-monto-manual').value = "";
          labelManual.innerText = "Venta en el Negocio (Mercado Libre)";
          descManual.innerText = "Operación con terminal Mercado Libre para gastos del negocio. Escriba el monto directamente.";
        }
      } else if (srv === 'bbva') {
        if (currentOpType === 'ingreso') {
          currentOpType = 'salida'; // Force switch to Salida without calling setOpType (avoid recursion)
          tabIngreso.className = "flex-1 py-4 text-center font-bold text-sm tracking-wider uppercase transition border-b-2 border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50/50";
          document.getElementById('tab-salida').className = "flex-1 py-4 text-center font-bold text-sm tracking-wider uppercase transition border-b-2 border-rose-500 text-rose-600 bg-rose-50/20";
          document.getElementById('btn-procesar-operacion').className = "w-full bg-rose-500 hover:bg-rose-600 text-white font-bold py-3.5 px-4 rounded-xl text-sm transition shadow-md shadow-rose-100 flex items-center justify-center gap-2";
        }
        tabIngreso.disabled = true; // Disable Ingreso tab visually and functionally
        tabIngreso.classList.add('opacity-50', 'cursor-not-allowed');
      } else if (srv === 'capital') {
        panelOrigen.classList.add('hidden');
        panelManual.classList.add('hidden');

        const panelCapital = document.getElementById('panel-anexar-capital');
        const panelRetiro = document.getElementById('panel-calculadora-retiro');
        const btnProcesar = document.getElementById('btn-procesar-operacion');
        
        const fisicaSeccion = document.getElementById('dash-charola-fisica-seccion');
        const placeholderSeccion = document.getElementById('dash-charola-placeholder');
        const limpiarBtn = document.getElementById('dash-charola-limpiar-btn');
        const ultimosMovsSeccion = document.getElementById('dash-ultimos-movimientos-seccion');
        const charolaTituloEl = document.getElementById('dash-charola-titulo');
        const capitalMovsSeccion = document.getElementById('dash-capital-movimientos-seccion');

        if (currentOpType === 'ingreso') {
          // Vista de Anexo/Depósito de Capital
          if (panelCapital) panelCapital.classList.remove('hidden');
          if (panelRetiro) panelRetiro.classList.add('hidden');
          if (btnProcesar) btnProcesar.classList.add('hidden');

          // Ocultar sección de movimientos de la izquierda (ahora va en modal)
          if (capitalMovsSeccion) capitalMovsSeccion.classList.add('hidden');
          if (placeholderSeccion) placeholderSeccion.classList.add('hidden');
          if (ultimosMovsSeccion) ultimosMovsSeccion.classList.add('hidden');

          if (charolaTituloEl) {
            charolaTituloEl.innerHTML = 'Sistema Híbrido';
            charolaTituloEl.className = 'font-bold text-slate-800 dark:text-white text-sm uppercase tracking-wider';
          }
          
          abrirAnexarCapital();
        } else {
          // Vista de Retiro/Egreso de Capital
          if (panelCapital) panelCapital.classList.add('hidden');
          if (panelRetiro) panelRetiro.classList.remove('hidden');
          if (btnProcesar) btnProcesar.classList.remove('hidden');

          if (panelMotivoCapital) {
            panelMotivoCapital.classList.remove('hidden');
            document.getElementById('op-motivo-capital').value = "";
            document.getElementById('op-motivo-capital').placeholder = "Ej. Retiro de utilidades, Traspaso a cuenta";
          }

          // Columna izquierda: mostrar charola física, ocultar lista de movimientos
          if (fisicaSeccion) fisicaSeccion.classList.remove('hidden');
          if (placeholderSeccion) placeholderSeccion.classList.add('hidden');
          if (limpiarBtn) limpiarBtn.classList.remove('hidden');
          if (ultimosMovsSeccion) ultimosMovsSeccion.classList.add('hidden');
          if (capitalMovsSeccion) capitalMovsSeccion.classList.add('hidden');

          if (charolaTituloEl) {
            charolaTituloEl.innerHTML = 'Charola de Efectivo (Ingresa Piezas)';
            charolaTituloEl.className = 'font-bold text-slate-800 dark:text-white text-sm uppercase tracking-wider';
          }
          
          calcularRetiroOperacion();
        }
      } else if (srv === 'caja') {
        panelUbicacionBoveda.classList.remove('hidden');
        const panelMontoBoveda = document.getElementById('panel-monto-boveda');
        const labelMontoBoveda = document.getElementById('label-monto-boveda');
        
        const labelUbicacion = document.getElementById('label-ubicacion-boveda');
        const inputUbicacion = document.getElementById('op-ubicacion-boveda');
        inputUbicacion.value = "";
        
        if (currentOpType === 'ingreso') {
          if (panelMontoBoveda) panelMontoBoveda.classList.remove('hidden');
          labelUbicacion.innerText = "Destino / Lugar de guardado";
          inputUbicacion.placeholder = "Ej. Caja fuerte principal, Sobre de depósito";
          if (labelMontoBoveda) labelMontoBoveda.innerText = "Monto a Depositar en Bóveda ($)";
        } else {
          if (panelMontoBoveda) panelMontoBoveda.classList.add('hidden'); // Ocultar cuadro duplicado
          labelUbicacion.innerText = "Origen / Lugar de salida";
          inputUbicacion.placeholder = "Ej. Caja fuerte principal, Compartimento B";
        }
      } else if (srv === 'cambio') {
        panelOrigen.classList.add('hidden');
        document.getElementById('panel-cambio-salida').classList.remove('hidden');
        document.getElementById('op-tabs-container').classList.add('hidden');
        
        const charolaTituloEl = document.getElementById('dash-charola-titulo');
        if (charolaTituloEl) {
          charolaTituloEl.innerHTML = `📥 EFECTIVO RECIBIDO <span class="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-md px-1.5 py-0.5 ml-2 normal-case font-bold flex items-center gap-0.5"><i data-lucide="arrow-down-left" class="w-3.5 h-3.5 text-emerald-500"></i> Entrada a caja</span>`;
          charolaTituloEl.className = 'font-black text-emerald-600 dark:text-emerald-400 text-sm uppercase tracking-wider flex items-center';
        }

        setCambioSalidaModo('sugerido');
        
        lucide.createIcons();
      }

      // Resaltar tarjeta correspondiente al valor del select
      const srvIds = {
        'yastas': 'card-yastas',
        'meli': 'card-meli',
        'banorte': 'card-banorte',
        'bbva': 'card-bbva',
        'tconecta': 'card-tconecta',
        'transferencia': 'card-transferencia',
        'caja': 'card-caja',
        'capital': 'card-capital',
        'cambio': 'card-cambio',
        'vales': 'card-vales'
      };
      Object.keys(srvIds).forEach(key => {
        const card = document.getElementById(srvIds[key]);
        if (card) {
          if (key === srv) {
            card.classList.add('ring-4', 'ring-indigo-600', 'ring-offset-2', 'shadow-md');
          } else {
            card.classList.remove('ring-4', 'ring-indigo-600', 'ring-offset-2', 'shadow-md');
          }
        }
      });

      // Determinar si la operación usa la Charola de Efectivo Físico o es 100% digital/manual
      let usesCharola = true;
      if (srv === 'banorte' || srv === 'transferencia' || srv === 'vales') {
        usesCharola = false;
      } else if (srv === 'meli') {
        const meliModo = document.getElementById('op-modo-meli-val') ? document.getElementById('op-modo-meli-val').value : 'tienda';
        usesCharola = (meliModo === 'tienda');
      } else if (srv === 'capital') {
        usesCharola = (currentOpType === 'salida' || modoAnexarCapital === 'efectivo');
      } else if (srv === 'yastas' && currentOpType === 'recarga') {
        const recargaMetodo = document.getElementById('op-metodo-recarga-val') ? document.getElementById('op-metodo-recarga-val').value : 'efectivo';
        usesCharola = (recargaMetodo === 'efectivo');
      } else if (srv === 'tconecta' && currentOpType === 'ingreso') {
        const recargaMetodo = document.getElementById('op-metodo-recarga-val') ? document.getElementById('op-metodo-recarga-val').value : 'efectivo';
        usesCharola = (recargaMetodo === 'efectivo');
      }

      const fisicaSeccion = document.getElementById('dash-charola-fisica-seccion');
      const placeholderSeccion = document.getElementById('dash-charola-placeholder');
      const limpiarBtn = document.getElementById('dash-charola-limpiar-btn');
      const ultimosMovsSeccion = document.getElementById('dash-ultimos-movimientos-seccion');

      const isBanorte = (srv === 'banorte');
      const isMeliNegocio = (srv === 'meli' && !usesCharola);
      const isVales = (srv === 'vales');

      if (fisicaSeccion && placeholderSeccion && limpiarBtn) {
        // Por defecto, resetear el desglose si no usa charola
        if (!usesCharola) {
          const inputs = document.querySelectorAll('.denom-input-field[id^="dash-"]');
          inputs.forEach(inp => {
            inp.value = 0;
            const sub = document.getElementById(`dash-sub-${inp.getAttribute('data-denom')}`);
            if (sub) sub.innerText = fmt.format(0);
          });
        }

        if (isBanorte || isMeliNegocio || isVales) {
          // Ocultar charola física, placeholder y botón limpiar
          fisicaSeccion.classList.add('hidden');
          placeholderSeccion.classList.add('hidden');
          limpiarBtn.classList.add('hidden');

          // Mostrar sólo los últimos movimientos en el espacio completo
          if (ultimosMovsSeccion) ultimosMovsSeccion.classList.remove('hidden');

          // Personalizar título
          if (charolaTituloEl) {
            charolaTituloEl.innerHTML = `📊 HISTORIAL RECIENTE (${isBanorte ? 'BANORTE' : (isVales ? 'VALES' : 'MERCADO LIBRE')})`;
            charolaTituloEl.className = 'font-bold text-slate-800 dark:text-white text-sm uppercase tracking-wider';
          }
        } else {
          // Comportamiento estándar (ocultar últimos movimientos de esta área para otros servicios)
          if (ultimosMovsSeccion) ultimosMovsSeccion.classList.add('hidden');

          if (charolaTituloEl) {
            charolaTituloEl.innerHTML = srv === 'cambio' 
              ? `📥 EFECTIVO RECIBIDO <span class="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-md px-1.5 py-0.5 ml-2 normal-case font-bold flex items-center gap-0.5"><i data-lucide="arrow-down-left" class="w-3.5 h-3.5 text-emerald-500"></i> Entrada a caja</span>`
              : (srv === 'yastas' && currentOpType === 'redeposito')
                ? `💰 EFECTIVO DE RE-DEPÓSITO`
                : 'Charola de Efectivo (Ingresa Piezas)';
            
            charolaTituloEl.className = (srv === 'cambio')
              ? 'font-black text-emerald-600 dark:text-emerald-400 text-sm uppercase tracking-wider flex items-center'
              : (srv === 'yastas' && currentOpType === 'redeposito')
                ? 'font-black text-indigo-600 dark:text-indigo-400 text-sm uppercase tracking-wider'
                : 'font-bold text-slate-800 dark:text-white text-sm uppercase tracking-wider';
          }

          // Restablecer estilos de la charola por defecto
          fisicaSeccion.classList.remove('opacity-40', 'pointer-events-none');

          if (usesCharola) {
            fisicaSeccion.classList.remove('hidden');
            placeholderSeccion.classList.add('hidden');
            limpiarBtn.classList.remove('hidden');
          } else {
            // Mostrar charola desactivada (opaca) en lugar de ocultarla
            fisicaSeccion.classList.remove('hidden');
            fisicaSeccion.classList.add('opacity-40', 'pointer-events-none');
            placeholderSeccion.classList.add('hidden');
            limpiarBtn.classList.add('hidden');
          }
        }
      }

      cargarSaldosDigitales();
      calcularTotalLocal();
      calcularCambioOperacion();
      calcularRetiroOperacion();
    }

    function seleccionarServicioCard(srv) {
      const select = document.getElementById('op-service');
      if (!select) return;

      const prevSrv = select.value;
      if (prevSrv === 'bbva' && srv !== 'bbva') {
        currentOpType = 'ingreso';
      }

      if ((currentOpType === 'redeposito' || currentOpType === 'recarga') && srv !== 'yastas') {
        currentOpType = 'ingreso';
      }

      // Actualizar destaque visual de las tarjetas con su color distintivo
      const srvThemes = {
        'yastas': { ring: 'ring-purple-600', ringDark: 'dark:ring-purple-400' },
        'banorte': { ring: 'ring-rose-600', ringDark: 'dark:ring-rose-400' },
        'meli': { ring: 'ring-amber-500', ringDark: 'dark:ring-amber-400' },
        'bbva': { ring: 'ring-blue-700', ringDark: 'dark:ring-blue-500' },
        'tconecta': { ring: 'ring-sky-500', ringDark: 'dark:ring-sky-400' },
        'capital': { ring: 'ring-teal-600', ringDark: 'dark:ring-teal-400' },
        'caja': { ring: 'ring-slate-700', ringDark: 'dark:ring-slate-400' },
        'cambio': { ring: 'ring-amber-600', ringDark: 'dark:ring-amber-400' },
        'vales': { ring: 'ring-fuchsia-600', ringDark: 'dark:ring-fuchsia-400' }
      };

      const srvIds = {
        'yastas': 'card-yastas',
        'meli': 'card-meli',
        'banorte': 'card-banorte',
        'bbva': 'card-bbva',
        'tconecta': 'card-tconecta',
        'caja': 'card-caja',
        'capital': 'card-capital',
        'cambio': 'card-cambio',
        'vales': 'card-vales'
      };

      Object.keys(srvIds).forEach(key => {
        const card = document.getElementById(srvIds[key]);
        if (card) {
          const theme = srvThemes[key];
          // Limpiar cualquier resaltado activo previo de cualquier color
          card.classList.remove(
            'ring-4', 'ring-offset-2', 'shadow-md',
            'ring-indigo-600', 'ring-purple-600', 'ring-rose-600', 'ring-amber-500', 'ring-blue-700', 'ring-sky-500', 'ring-teal-600', 'ring-slate-700', 'ring-amber-600',
            'dark:ring-purple-400', 'dark:ring-rose-400', 'dark:ring-amber-400', 'dark:ring-blue-500', 'dark:ring-sky-400', 'dark:ring-teal-400', 'dark:ring-slate-400'
          );
          if (key === srv && theme) {
            card.classList.add('ring-4', theme.ring, theme.ringDark, 'ring-offset-2', 'shadow-md');
          }
        }
      });

      if (srv === 'capital') {
        select.value = srv;

        // Reset inputs de capital
        const inputTerminal = document.getElementById('cap-monto-terminal');
        if (inputTerminal) inputTerminal.value = '';
        
        const inputMotivo = document.getElementById('cap-motivo');
        if (inputMotivo) inputMotivo.value = '';

        setModoAnexarCapital('efectivo');
      } else {
        // Para otros servicios: ocultar paneles de capital
        const panelCapital = document.getElementById('panel-anexar-capital');
        const capitalMovsSeccion = document.getElementById('dash-capital-movimientos-seccion');
        if (panelCapital) panelCapital.classList.add('hidden');
        if (capitalMovsSeccion) capitalMovsSeccion.classList.add('hidden');
      }

      // Para todos los servicios (incluyendo capital): restaurar tabs y botón normal
      const tabsContainer = document.getElementById('op-tabs-container');
      const btnProcesar = document.getElementById('btn-procesar-operacion');

      if (tabsContainer) tabsContainer.classList.remove('hidden');
      if (btnProcesar) btnProcesar.classList.remove('hidden');

      select.value = srv;
      actualizarFormularioOperacion();
      cargarSaldosDigitales();
      if (srv === 'meli' && typeof consultarGananciasMeliApi === 'function') {
        consultarGananciasMeliApi(true);
      }
    }


    function setRecargaMetodo(metodo) {
      const srv = document.getElementById('op-service').value;
      const valInput = document.getElementById('op-metodo-recarga-val');
      if (!valInput) return;
      valInput.value = metodo;

      const btnEfectivo = document.getElementById('btn-recarga-metodo-efectivo');
      const btnTerminal = document.getElementById('btn-recarga-metodo-terminal');
      const descEl = document.getElementById('desc-recarga-metodo');

      const fisicaSeccion = document.getElementById('dash-charola-fisica-seccion');
      const placeholderSeccion = document.getElementById('dash-charola-placeholder');
      const limpiarBtn = document.getElementById('dash-charola-limpiar-btn');

      if (metodo === 'efectivo') {
        if (btnEfectivo) btnEfectivo.className = "flex-grow py-2.5 rounded-xl text-xs font-bold border-2 border-teal-500 text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950 transition";
        if (btnTerminal) btnTerminal.className = "flex-grow py-2.5 rounded-xl text-xs font-bold border-2 border-transparent text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 transition";
        
        if (descEl) {
          descEl.innerText = srv === 'tconecta'
            ? "El cliente paga con efectivo. El efectivo ingresa a caja y el saldo digital de T-Conecta aumenta."
            : "El cliente paga con efectivo. El efectivo ingresa a caja y el saldo de la terminal disminuye.";
        }

        // Mostrar charola activa
        if (fisicaSeccion) {
          fisicaSeccion.classList.remove('hidden', 'opacity-40', 'pointer-events-none');
        }
        if (placeholderSeccion) placeholderSeccion.classList.add('hidden');
        if (limpiarBtn) limpiarBtn.classList.remove('hidden');
        
        toggleCharolaInputs(false);
      } else {
        if (btnEfectivo) btnEfectivo.className = "flex-grow py-2.5 rounded-xl text-xs font-bold border-2 border-transparent text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 transition";
        if (btnTerminal) btnTerminal.className = "flex-grow py-2.5 rounded-xl text-xs font-bold border-2 border-teal-500 text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950 transition";
        
        if (descEl) {
          descEl.innerText = srv === 'tconecta'
            ? "El cliente paga con tarjeta en la terminal. El efectivo de la caja no cambia y el saldo digital de T-Conecta aumenta."
            : "El cliente paga con depósito/transferencia directo a la terminal. El saldo de la terminal Yastas aumenta por el abono.";
        }

        // Mostrar charola desactivada (opaca)
        if (fisicaSeccion) {
          fisicaSeccion.classList.remove('hidden');
          fisicaSeccion.classList.add('opacity-40', 'pointer-events-none');
        }
        if (placeholderSeccion) placeholderSeccion.classList.add('hidden');
        if (limpiarBtn) limpiarBtn.classList.add('hidden');
      }
      actualizarMontoRecarga();
    }

    function actualizarMontoRecarga() {
      const input = document.getElementById('op-recarga-monto');
      const monto = input ? (parseFloat(input.value) || 0) : 0;
      
      const inputDep = document.getElementById('op-cambio-deposito');
      if (inputDep) inputDep.value = input ? input.value : '';

      calcularCambioOperacion();

      const btn = document.getElementById('btn-procesar-operacion');
      if (btn) {
        btn.disabled = false;
        btn.classList.remove('opacity-50', 'cursor-not-allowed');
        btn.innerHTML = monto > 0 
          ? `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Registrar Recarga ${fmt.format(monto)}`
          : `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Autorizar Recarga`;
      }
    }


    function setBanorteMetodo(metodo) {
      const valInput = document.getElementById('op-metodo-banorte-val');
      if (!valInput) return;
      valInput.value = metodo;

      const btnTerminal = document.getElementById('btn-metodo-terminal');
      const btnTransferencia = document.getElementById('btn-metodo-transferencia');
      const descManual = document.getElementById('desc-monto-manual');

      if (metodo === 'terminal') {
        btnTerminal.className = "py-2.5 px-3 rounded-lg border text-xs font-bold transition flex items-center justify-center gap-1.5 border-rose-500 text-rose-600 bg-rose-50";
        btnTransferencia.className = "py-2.5 px-3 rounded-lg border text-xs font-bold transition flex items-center justify-center gap-1.5 border-slate-200 text-slate-500 bg-white hover:bg-slate-50";
        if (descManual) descManual.innerText = "Venta con terminal Banorte. Deduce automáticamente un 2.32% de comisión bancaria.";
      } else {
        btnTerminal.className = "py-2.5 px-3 rounded-lg border text-xs font-bold transition flex items-center justify-center gap-1.5 border-slate-200 text-slate-500 bg-white hover:bg-slate-50";
        btnTransferencia.className = "py-2.5 px-3 rounded-lg border text-xs font-bold transition flex items-center justify-center gap-1.5 border-rose-500 text-rose-600 bg-rose-50";
        if (descManual) descManual.innerText = "Pago con transferencia a Banorte. No aplica comisión.";
      }
    }

    function setMeliModo(modo) {
      const valInput = document.getElementById('op-modo-meli-val');
      if (!valInput) return;
      valInput.value = modo;

      const btnTienda = document.getElementById('btn-meli-tienda');
      const btnNegocio = document.getElementById('btn-meli-negocio');

      if (modo === 'tienda') {
        btnTienda.className = "py-2.5 px-3 rounded-xl border-2 text-xs font-black transition flex items-center justify-center gap-1.5 border-amber-600 bg-amber-500 text-white shadow-md shadow-amber-500/20";
        btnNegocio.className = "py-2.5 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800";
      } else {
        btnTienda.className = "py-2.5 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800";
        btnNegocio.className = "py-2.5 px-3 rounded-xl border-2 text-xs font-black transition flex items-center justify-center gap-1.5 border-amber-600 bg-amber-500 text-white shadow-md shadow-amber-500/20";
      }
      
      actualizarFormularioOperacion();
    }



    // === VALIDAR OPERACIÓN Y PROCESAR ===
    function abrirModalPIN() {
      if (!sessionActive) return;
      const srv = document.getElementById('op-service').value;

      if (srv === 'yastas' && currentOpType === 'redeposito') {
        const totalRetiros = redepositoRetiros.reduce((sum, val) => sum + val, 0);
        const charolaSum = getCharolaFisicaTotalSum();
        const totalDeposito = totalRetiros + charolaSum;
        const diff = charolaSum;

        if (totalRetiros <= 0) {
          mostrarToast("Ingrese al menos un retiro virtual.", "error");
          return;
        }

        const balances = DB.get('balances', {});
        const saldoTerminal = balances.yastasTerminal || 0;
        if (totalDeposito > saldoTerminal) {
          mostrarAlertaError("Saldo Insuficiente en Terminal", `El depósito calculado de <b>${fmt.format(totalDeposito)}</b> supera el saldo disponible en tu terminal Yastas (disponible: <b>${fmt.format(saldoTerminal)}</b>).<br><br>Por favor, recargue saldo en la terminal antes de continuar.`);
          return;
        }
        if (Math.abs(charolaSum - Math.abs(diff)) < 0.01) {
          // Coincide, todo bien
        } else {
          mostrarToast(`La charola física (${fmt.format(charolaSum)}) no coincide con la diferencia de efectivo (${fmt.format(Math.abs(diff))}).`, "error");
          return;
        }

        // Si diff < 0, se entrega efectivo al cliente. Validar stock.
        if (diff < 0) {
          const inventory = DB.get('inventory', {});
          let errorStock = false;
          const inputs = document.querySelectorAll('.denom-input-field[id^="dash-"]');
          inputs.forEach(inp => {
            const denom = parseFloat(inp.getAttribute('data-denom'));
            const cant = parseInt(inp.value) || 0;
            if (cant > (inventory[denom] || 0)) {
              errorStock = true;
            }
          });
          if (errorStock) {
            mostrarToast("Error: La charola no tiene suficientes piezas de esa denominación para entregar al cliente.", "error");
            return;
          }
        }

        // Título del modal del PIN
        document.getElementById('pin-modal-titulo').innerText = `RE-DEPÓSITO: YASTAS`;
        const actionDesc = diff > 0 
          ? `Ingreso neto de ${fmt.format(diff)} (Depósito: ${fmt.format(totalDeposito)} | Retiros: ${fmt.format(totalRetiros)})`
          : (diff < 0 
              ? `Egreso neto de ${fmt.format(Math.abs(diff))} (Depósito: ${fmt.format(totalDeposito)} | Retiros: ${fmt.format(totalRetiros)})`
              : `Operación neta a $0.00 (Depósito: ${fmt.format(totalDeposito)} | Retiros: ${fmt.format(totalRetiros)})`);
        
        document.getElementById('pin-modal-desc').innerText = `Se va a autorizar la operación de Re-depósito. ${actionDesc}. Ingrese su PIN.`;
        
        abrirPINModal("Confirmación de Re-depósito", (opName) => {
          completarTransaccion(opName, charolaSum);
        }, { servicio: 'yastas', tipo: 'redeposito', montos: [totalDeposito, totalRetiros, charolaSum, ...redepositoRetiros] });
        return;
      }

      let totalSum = 0;

      const isRecargaTerminal = (srv === 'yastas' && currentOpType === 'recarga' && document.getElementById('op-metodo-recarga-val') && document.getElementById('op-metodo-recarga-val').value === 'terminal');
      const isRecargaTConectaTerminal = (srv === 'tconecta' && currentOpType === 'ingreso' && document.getElementById('op-metodo-recarga-val') && document.getElementById('op-metodo-recarga-val').value === 'terminal');
      const isManualAmount = (srv === 'banorte' || srv === 'transferencia' || srv === 'vales' || (srv === 'meli' && document.getElementById('op-modo-meli-val').value === 'negocio') || isRecargaTerminal || isRecargaTConectaTerminal);

      if (isManualAmount) {
        const inputVal = (isRecargaTerminal || isRecargaTConectaTerminal) ? document.getElementById('op-recarga-monto') : document.getElementById('op-monto-manual');
        const manualVal = inputVal ? parseFloat(inputVal.value) : 0;
        if (isNaN(manualVal) || manualVal <= 0) {
          mostrarToast("Ingrese un monto válido.", "error");
          return;
        }

        // Validación de saldo de terminal para retiros de Banorte
        if (srv === 'banorte' && currentOpType === 'salida') {
          const balances = DB.get('balances', {});
          const saldoBanorte = balances.banorte || 0;
          if (manualVal > saldoBanorte) {
            mostrarAlertaError("Saldo Insuficiente en Banorte", `El retiro de <b>${fmt.format(manualVal)}</b> supera el saldo disponible en tu cuenta Banorte (disponible: <b>${fmt.format(saldoBanorte)}</b>).<br><br>Por favor, ingrese un monto menor o ajuste el saldo disponible.`);
            return;
          }
        }
        totalSum = manualVal;
      }

      // Validaciones de campos de texto requeridos
      if (srv === 'transferencia') {
        const concepto = document.getElementById('op-concepto-transferencia').value.trim();
        if (!concepto) {
          mostrarToast("Ingrese el concepto de la transferencia.", "error");
          return;
        }
      } else if (srv === 'vales') {
        const nombreVale = document.getElementById('op-nombre-vale').value.trim();
        if (!nombreVale) {
          mostrarToast("Ingrese el nombre del cliente que entrega el vale.", "error");
          return;
        }
      } else if (srv === 'capital') {
        const motivo = document.getElementById('op-motivo-capital').value.trim();
        if (!motivo) {
          mostrarToast("Ingrese el motivo de la operación de capital.", "error");
          return;
        }
      } else if (srv === 'banorte' && currentOpType === 'salida') {
        const motivo = document.getElementById('op-motivo-capital').value.trim();
        if (!motivo) {
          mostrarToast("Ingrese el motivo del retiro de Banorte.", "error");
          return;
        }
      } else if (srv === 'caja') {
        const ubicacion = document.getElementById('op-ubicacion-boveda').value.trim();
        if (!ubicacion) {
          const msg = currentOpType === 'ingreso' 
            ? "Ingrese el destino / lugar de guardado del dinero en la bóveda." 
            : "Ingrese el origen / lugar de salida del dinero de la bóveda.";
          mostrarToast(msg, "error");
          return;
        }

        const inputMontoBoveda = document.getElementById('op-monto-boveda');
        const montoBoveda = inputMontoBoveda ? parseFloat(inputMontoBoveda.value) || 0 : 0;
        if (montoBoveda <= 0) {
          mostrarToast("Ingrese el monto total de la operación de bóveda.", "error");
          return;
        }
      }

      const inputs = document.querySelectorAll('.denom-input-field[id^="dash-"]');
      inputs.forEach(inp => {
        const denom = parseFloat(inp.getAttribute('data-denom'));
        const cant = parseInt(inp.value) || 0;
        totalSum += denom * cant;
      });

      // Validación de doble confirmación para Bóveda (comparar charola vs monto indicado)
      if (srv === 'caja') {
        const inputMontoBoveda = document.getElementById('op-monto-boveda');
        const montoBoveda = inputMontoBoveda ? parseFloat(inputMontoBoveda.value) || 0 : 0;
        if (Math.abs(totalSum - montoBoveda) > 0.01) {
          mostrarToast(`El desglose físico de la charola (${fmt.format(totalSum)}) no coincide con el monto indicado para la bóveda (${fmt.format(montoBoveda)}).`, "error");
          return;
        }
      }

      if (srv === 'cambio') {
        let totalEntrada = totalSum;
        let totalSalida = 0;
        const idsMap = {
          'cambio-out-1000': 1000,
          'cambio-out-500': 500,
          'cambio-out-200': 200,
          'cambio-out-100': 100,
          'cambio-out-50': 50,
          'cambio-out-20': 20,
          'cambio-out-m10': 10,
          'cambio-out-m5': 5,
          'cambio-out-m2': 2,
          'cambio-out-m1': 1,
          'cambio-out-m05': 0.5
        };
        
        let errorStock = false;
        let denomError = '';
        const inventory = DB.get('inventory', {});

        Object.keys(idsMap).forEach(id => {
          const denom = idsMap[id];
          const cantOut = parseInt(document.getElementById(id).value) || 0;
          totalSalida += cantOut * denom;
          if (cantOut > (inventory[denom] || 0)) {
            errorStock = true;
            denomError = fmt.format(denom);
          }
        });

        if (totalEntrada <= 0) {
          mostrarToast("Ingrese las piezas recibidas en la charola izquierda.", "error");
          return;
        }
        if (totalEntrada !== totalSalida) {
          mostrarToast("El total de piezas recibidas no coincide con el total de piezas a entregar.", "error");
          return;
        }
        if (errorStock) {
          mostrarToast(`Error: La charola no tiene suficientes piezas de ${denomError} para entregar.`, "error");
          return;
        }
      } else if (!isManualAmount && totalSum <= 0) {
        const isRetiro = currentOpType === 'salida';
        const isPhysical = (srv === 'yastas' || srv === 'bbva' || srv === 'capital' || srv === 'tconecta' || (srv === 'meli' && document.getElementById('op-modo-meli-val').value === 'tienda'));
        const hasRetiroAsistido = (isRetiro && isPhysical);

        if (hasRetiroAsistido && currentModoRetiro === 'sugerido') {
          const inputRet = document.getElementById('op-retiro-monto');
          const montoRet = inputRet ? parseFloat(inputRet.value) : 0;
          if (montoRet <= 0) {
            mostrarToast("Por favor, ingrese el monto a retirar.", "error");
            return;
          }
          if (!currentSugerenciaRetiro) {
            mostrarToast("No hay suficiente efectivo físico en caja para este retiro.", "error");
            return;
          }
        } else {
          mostrarToast("Anote las piezas en la charola izquierda.", "error");
          return;
        }
      }

      // Validación de stock de la charola para salidas en efectivo
      // En 'cambio' la charola izquierda es efectivo RECIBIDO; su stock de salida ya se validó arriba (cambio-out-*)
      const isSalidaDeCaja = (srv === 'cambio') ? false : (srv === 'caja') ? (currentOpType === 'ingreso') : (currentOpType === 'salida');
      if (isSalidaDeCaja && !isManualAmount) {
        const isRetiro = (srv !== 'caja' && currentOpType === 'salida');
        const isPhysical = (srv === 'yastas' || srv === 'bbva' || srv === 'capital' || srv === 'tconecta' || (srv === 'meli' && document.getElementById('op-modo-meli-val').value === 'tienda'));
        const hasRetiroAsistido = (isRetiro && isPhysical);

        if (!(hasRetiroAsistido && currentModoRetiro === 'sugerido')) {
          const inventory = DB.get('inventory', {});
          let errorStock = false;
          inputs.forEach(inp => {
            const denom = parseFloat(inp.getAttribute('data-denom'));
            const cant = parseInt(inp.value) || 0;
            if (cant > (inventory[denom] || 0)) {
              errorStock = true;
            }
          });
          if (errorStock) {
            mostrarToast("Error: La charola no tiene suficientes piezas de esa denominación para el retiro.", "error");
            return;
          }
        }
      }

      // Validación extra para Meli Salida: total disponible en caja debe alcanzar
      if (srv === 'meli' && currentOpType === 'salida') {
        const inventory = DB.get('inventory', {});
        let totalEnCaja = 0;
        Object.keys(inventory).forEach(d => { totalEnCaja += parseInt(d) * (inventory[d] || 0); });
        
        const isMeliTienda = document.getElementById('op-modo-meli-val').value === 'tienda';
        const checkAmount = (isMeliTienda && currentModoRetiro === 'sugerido')
          ? (parseFloat(document.getElementById('op-retiro-monto').value) || 0)
          : totalSum;

        if (checkAmount > totalEnCaja) {
          mostrarToast(`No hay suficiente efectivo en caja para este retiro de Meli. Disponible: ${fmt.format(totalEnCaja)}.`, "error");
          return;
        }
      }

      // Validación para Meli Ingreso (Depósito): debe haber saldo en la terminal Mercado Libre
      if (srv === 'meli' && currentOpType === 'ingreso') {
        const balances = DB.get('balances', {});
        const meliModo = document.getElementById('op-modo-meli-val').value;
        if (meliModo === 'tienda') {
          const saldoMeli = balances.meli || 0;
          if (totalSum > saldoMeli) {
            mostrarAlertaError("Saldo Insuficiente en Terminal Mercado Libre", `El depósito de <b>${fmt.format(totalSum)}</b> supera el saldo disponible en tu terminal Mercado Libre (disponible: <b>${fmt.format(saldoMeli)}</b>).<br><br>Por favor, recargue saldo en la terminal antes de continuar.`);
            return;
          }
        }
      }

      // Validación de stock propio de la Bóveda al RETIRAR (= retirar de bóveda a caja)
      if (srv === 'caja' && currentOpType === 'salida') {
        const inventoryBoveda = DB.get('inventoryBoveda', {});
        let errorBoveda = false;
        let errorDetalle = '';
        inputs.forEach(inp => {
          const denom = parseFloat(inp.getAttribute('data-denom'));
          const cant = parseInt(inp.value) || 0;
          if (cant > (inventoryBoveda[denom] || 0)) {
            errorBoveda = true;
            errorDetalle = `No hay suficientes billetes/monedas de $${denom} en la bóveda (hay ${inventoryBoveda[denom] || 0}).`;
          }
        });
        if (errorBoveda) {
          mostrarToast(`Bóveda: ${errorDetalle}`, "error");
          return;
        }
      }

      // Validación de saldo de terminal para depósitos de Yastas
      if (srv === 'yastas' && currentOpType === 'ingreso') {
        const balances = DB.get('balances', {});
        const saldoTerminal = balances.yastasTerminal || 0;
        if (totalSum > saldoTerminal) {
          mostrarAlertaError("Saldo Insuficiente en Terminal", `El depósito de <b>${fmt.format(totalSum)}</b> supera el saldo disponible en tu terminal Yastas (disponible: <b>${fmt.format(saldoTerminal)}</b>).<br><br>Por favor, recargue saldo en la terminal antes de continuar.`);
          return;
        }
      }

      const actionText = currentOpType === 'ingreso' ? 'INGRESO' : 'SALIDA';
      document.getElementById('pin-modal-titulo').innerText = `${actionText}: ${srv.toUpperCase()}`;
      
      // Si es un retiro asistido en modo sugerido, el total es el monto del retiro
      const isRetiro = currentOpType === 'salida';
      const isPhysical = (srv === 'yastas' || srv === 'bbva' || srv === 'capital' || srv === 'tconecta' || (srv === 'meli' && document.getElementById('op-modo-meli-val').value === 'tienda'));
      const hasRetiroAsistido = (isRetiro && isPhysical);
      if (hasRetiroAsistido && currentModoRetiro === 'sugerido') {
        const inputRet = document.getElementById('op-retiro-monto');
        totalSum = inputRet ? (parseFloat(inputRet.value) || 0) : 0;
      }

      let descMonto = isManualAmount ? 'Valor Electrónico' : fmt.format(totalSum);
      document.getElementById('pin-modal-desc').innerText = `Se va a autorizar por un monto de ${descMonto}. Ingrese su PIN.`;

      const valorInput = (id) => { const el = document.getElementById(id); return el ? (parseFloat(el.value) || 0) : 0; };
      abrirPINModal(`Confirmación de ${actionText}`, (opName) => {
        completarTransaccion(opName, totalSum);
      }, {
        servicio: srv, tipo: currentOpType,
        montos: [totalSum, valorInput('op-cambio-deposito'), valorInput('op-retiro-monto'), valorInput('op-recarga-monto')],
      });
    }

    function completarTransaccion(opName, totalSum) {
      const srv = document.getElementById('op-service').value;
      const isRecarga = (srv === 'yastas' && currentOpType === 'recarga');
      
      let finalAmount = totalSum;
      if (isRecarga) {
        const inputRec = document.getElementById('op-recarga-monto');
        finalAmount = inputRec ? (parseFloat(inputRec.value) || 0) : 0;
      }

      const isIngreso = currentOpType === 'ingreso';
      let multiplier = isIngreso ? 1 : -1;
      if (srv === 'caja') {
        multiplier = isIngreso ? -1 : 1;
      }
      let commissionText = '';
      const isRecargaTerminal = (srv === 'yastas' && currentOpType === 'recarga' && document.getElementById('op-metodo-recarga-val') && document.getElementById('op-metodo-recarga-val').value === 'terminal');
      const isRecargaTConectaTerminal = (srv === 'tconecta' && currentOpType === 'ingreso' && document.getElementById('op-metodo-recarga-val') && document.getElementById('op-metodo-recarga-val').value === 'terminal');
      const isManualAmount = (srv === 'banorte' || srv === 'transferencia' || srv === 'vales' || (srv === 'meli' && document.getElementById('op-modo-meli-val').value === 'negocio') || isRecargaTerminal || isRecargaTConectaTerminal);

      let montoDep = 0;
      if (isRecarga || (srv === 'tconecta' && isIngreso)) {
        const inputRec = document.getElementById('op-recarga-monto');
        montoDep = inputRec ? (parseFloat(inputRec.value) || 0) : 0;
      } else {
        const inputDep = document.getElementById('op-cambio-deposito');
        montoDep = inputDep ? (parseFloat(inputDep.value) || 0) : 0;
      }

      const hasCambio = ((isIngreso || isRecarga) && !isManualAmount && srv !== 'caja' && montoDep > 0 && totalSum > montoDep && currentSugerenciaCambio);
      
      if (hasCambio) {
        finalAmount = montoDep;
      }

      const isRetiro = currentOpType === 'salida';
      const isPhysical = (srv === 'yastas' || srv === 'bbva' || srv === 'capital' || srv === 'tconecta' || srv === 'caja' || (srv === 'meli' && document.getElementById('op-modo-meli-val').value === 'tienda'));
      const hasRetiroAsistido = (isRetiro && isPhysical);
      if (hasRetiroAsistido) {
        const inputRet = document.getElementById('op-retiro-monto');
        const montoRet = inputRet ? parseFloat(inputRet.value) : 0;
        if (montoRet > 0) {
          finalAmount = montoRet;
        }
      }

      const isRedeposito = (srv === 'yastas' && currentOpType === 'redeposito');
      let redepDiff = 0;
      let totalRetiros = 0;
      let totalDeposito = 0;
      let montoCambioRedep = 0;
      let charolaRedepSum = 0;
      if (isRedeposito) {
        totalRetiros = redepositoRetiros.reduce((sum, val) => sum + val, 0);
        charolaRedepSum = getCharolaFisicaTotalSum();
        const inputDep = document.getElementById('redep-monto-deposito');
        totalDeposito = inputDep ? (parseFloat(inputDep.value) || 0) : 0;
        const totalIngresado = totalRetiros + charolaRedepSum;
        const dif = totalIngresado - totalDeposito;
        montoCambioRedep = dif > 0 ? dif : 0;
        redepDiff = totalDeposito - totalRetiros;
      }

      if (isManualAmount) {
        const inputVal = (isRecargaTerminal || isRecargaTConectaTerminal) ? document.getElementById('op-recarga-monto') : document.getElementById('op-monto-manual');
        const manualVal = inputVal ? parseFloat(inputVal.value) : 0;
        if (isNaN(manualVal) || manualVal <= 0) {
          mostrarToast("Ingrese un monto válido.", "error");
          return;
        }
        if (srv === 'banorte' && isIngreso) {
          const metodo = document.getElementById('op-metodo-banorte-val').value;
          if (metodo === 'terminal') {
            const com = manualVal * 0.0232;
            finalAmount = manualVal - com;
            commissionText = `Tarjeta. Bruto: ${fmt.format(manualVal)}, Com (2.32%): ${fmt.format(com)}, Neto: ${fmt.format(finalAmount)}`;
          } else {
            finalAmount = manualVal;
            commissionText = `Transferencia. Neto: ${fmt.format(finalAmount)}`;
          }
        } else {
          finalAmount = manualVal;
        }
      }

      const balances = DB.get('balances', {});
      const inventory = DB.get('inventory', {});
      const inventoryBoveda = DB.get('inventoryBoveda', {});
      // Delta neto real de piezas de un re-depósito (lo que `pieces` de la bitácora no refleja con exactitud);
      // se guarda en extraData para poder revertirlo si el administrador borra la operación.
      const redepInventarioDelta = {};

      // 1. Modificar inventarios físicos
      if (srv === 'cambio') {
        const leftInputs = document.querySelectorAll('.denom-input-field[id^="dash-"]');
        leftInputs.forEach(inp => {
          const denom = parseFloat(inp.getAttribute('data-denom'));
          const cant = parseInt(inp.value) || 0;
          inventory[denom] = (inventory[denom] || 0) + cant;
        });

        const idsMap = {
          'cambio-out-1000': 1000,
          'cambio-out-500': 500,
          'cambio-out-200': 200,
          'cambio-out-100': 100,
          'cambio-out-50': 50,
          'cambio-out-20': 20,
          'cambio-out-m10': 10,
          'cambio-out-m5': 5,
          'cambio-out-m2': 2,
          'cambio-out-m1': 1,
          'cambio-out-m05': 0.5
        };
        Object.keys(idsMap).forEach(id => {
          const denom = idsMap[id];
          const cantOut = parseInt(document.getElementById(id).value) || 0;
          inventory[denom] = (inventory[denom] || 0) - cantOut;
        });
        DB.set('inventory', inventory);
      } else if (!isManualAmount && srv !== 'caja') {
        // Charola principal (para todas las ops de efectivo excepto bóveda)
        const inputs = document.querySelectorAll('.denom-input-field[id^="dash-"]');
        inputs.forEach(inp => {
          const denom = parseFloat(inp.getAttribute('data-denom'));
          const cant = parseInt(inp.value) || 0;
          
          let addPieces = isIngreso;
          if (isRedeposito) {
            addPieces = true; // Billetes/Monedas recibidos en charola entran a la caja
          }
          if (isRecarga) {
            addPieces = true; // Recarga en efectivo: entran piezas a caja
          }
          
          if (addPieces) {
            inventory[denom] = (inventory[denom] || 0) + cant;
          } else {
            inventory[denom] = (inventory[denom] || 0) - cant;
          }
          if (isRedeposito && cant) redepInventarioDelta[denom] = (redepInventarioDelta[denom] || 0) + cant;
        });

        // Descontar piezas de cambio en Re-depósito si aplica
        if (isRedeposito && montoCambioRedep > 0) {
          if (currentModoRedepCambio === 'sugerido' && currentSugerenciaRedepCambio) {
            Object.keys(currentSugerenciaRedepCambio).forEach(denomStr => {
              const denom = parseFloat(denomStr);
              const cantOut = currentSugerenciaRedepCambio[denomStr] || 0;
              inventory[denom] = (inventory[denom] || 0) - cantOut;
              if (cantOut) redepInventarioDelta[denom] = (redepInventarioDelta[denom] || 0) - cantOut;
            });
          } else if (currentModoRedepCambio === 'manual' && redepositoCambioManualPiezas) {
            Object.keys(redepositoCambioManualPiezas).forEach(denomStr => {
              const denom = parseFloat(denomStr);
              const cantOut = redepositoCambioManualPiezas[denomStr] || 0;
              inventory[denom] = (inventory[denom] || 0) - cantOut;
              if (cantOut) redepInventarioDelta[denom] = (redepInventarioDelta[denom] || 0) - cantOut;
            });
          }
        }

        // Descontar el cambio entregado al cliente si aplica
        if (hasCambio && currentSugerenciaCambio) {
          Object.keys(currentSugerenciaCambio).forEach(denomStr => {
            const denom = parseFloat(denomStr);
            const cantOut = currentSugerenciaCambio[denomStr] || 0;
            inventory[denom] = (inventory[denom] || 0) - cantOut;
          });
        }

        // Descontar piezas del retiro sugerido (Auto)
        if (hasRetiroAsistido && currentModoRetiro === 'sugerido' && currentSugerenciaRetiro) {
          Object.keys(currentSugerenciaRetiro).forEach(denomStr => {
            const denom = parseFloat(denomStr);
            const cantOut = currentSugerenciaRetiro[denomStr] || 0;
            inventory[denom] = (inventory[denom] || 0) - cantOut;
          });
        }

        // Sumar piezas devueltas a la caja en retiro manual si aplica
        if (hasRetiroAsistido && currentModoRetiro === 'manual' && currentDevolucionRetiro) {
          Object.keys(currentDevolucionRetiro).forEach(denomStr => {
            const denom = parseFloat(denomStr);
            const cantIn = currentDevolucionRetiro[denomStr] || 0;
            if (cantIn > 0) {
              inventory[denom] = (inventory[denom] || 0) + cantIn;
            }
          });
        }

        DB.set('inventory', inventory);
      }

      // Lógica especial para Bóveda (Caja Fuerte): usa inventario propio
      if (srv === 'caja') {
        const inputs = document.querySelectorAll('.denom-input-field[id^="dash-"]');
        inputs.forEach(inp => {
          const denom = parseFloat(inp.getAttribute('data-denom'));
          const cant = parseInt(inp.value) || 0;
          if (isIngreso) {
            // Ingreso a Bóveda (Depósito) → piezas salen de charola, entran a bóveda
            inventory[denom] = (inventory[denom] || 0) - cant;
            inventoryBoveda[denom] = (inventoryBoveda[denom] || 0) + cant;
          } else {
            // Salida de Bóveda (Retiro) → piezas salen de bóveda, entran a charola
            inventoryBoveda[denom] = (inventoryBoveda[denom] || 0) - cant;
            inventory[denom] = (inventory[denom] || 0) + cant;
          }
        });

        // Aplicar cambio devuelto a Bóveda si hubo devolución de billetes
        if (!isIngreso && currentDevolucionRetiro) {
          Object.keys(currentDevolucionRetiro).forEach(denomStr => {
            const denom = parseFloat(denomStr);
            const cantIn = currentDevolucionRetiro[denomStr] || 0;
            if (cantIn > 0) {
              inventoryBoveda[denom] = (inventoryBoveda[denom] || 0) + cantIn;
              if (devolucionBovedaOrigen === 'charola') {
                inventory[denom] = (inventory[denom] || 0) - cantIn;
              }
            }
          });
        }
        DB.set('inventory', inventory);
        DB.set('inventoryBoveda', inventoryBoveda);
        // Recalcular saldo bóveda
        let bovedaTotal = 0;
        Object.keys(inventoryBoveda).forEach(d => { bovedaTotal += parseFloat(d) * (inventoryBoveda[d] || 0); });
        balances.boveda = bovedaTotal;

        // Vínculo digital con Yastas Efectivo (Caja)
        if (!isIngreso) {
          // Salida de caja a bóveda: el efectivo en caja disminuye
          balances.yastasEfectivo = (balances.yastasEfectivo || 0) - finalAmount;
        } else {
          // Ingreso de bóveda a caja: el efectivo en caja aumenta
          balances.yastasEfectivo = (balances.yastasEfectivo || 0) + finalAmount;
        }
      }

      // 2. Modificar saldos digitales
      if (srv === 'yastas') {
        if (isRedeposito) {
          balances.yastasEfectivo = (balances.yastasEfectivo || 0) + (charolaRedepSum - montoCambioRedep);
          balances.yastasTerminal = (balances.yastasTerminal || 0) - (totalDeposito - totalRetiros);
        } else if (isRecarga) {
          const recargaMetodo = document.getElementById('op-metodo-recarga-val') ? document.getElementById('op-metodo-recarga-val').value : 'efectivo';
          if (recargaMetodo === 'efectivo') {
            balances.yastasEfectivo = (balances.yastasEfectivo || 0) + finalAmount;
            balances.yastasTerminal = (balances.yastasTerminal || 0) - finalAmount;
          } else {
            // Pago a Terminal: sube saldo terminal (+finalAmount), pero baja por la recarga (-finalAmount).
            // Efecto neto digital es 0; efectivo físico no cambia.
            balances.yastasTerminal = (balances.yastasTerminal || 0) + finalAmount - finalAmount;
          }
        } else {
          // Depósito del cliente (Ingreso): entra efectivo a caja (+efectivo), terminal entrega valor digital (-terminal)
          // Retiro del cliente (Salida): sale efectivo de caja (-efectivo), terminal recibe valor digital (+terminal)
          balances.yastasEfectivo = (balances.yastasEfectivo || 0) + (finalAmount * multiplier);
          const isRetiroGetnet = !isIngreso && currentTipoRetiroYastas === 'getnet';
          if (isRetiroGetnet) {
            // Retiro Getnet: la charola sale igual, pero el valor digital NO se suma a Terminal Yastas,
            // se acumula aparte en Getnet (se reinicia en cada cierre de turno).
            balances.yastasGetnet = (balances.yastasGetnet || 0) + finalAmount;
          } else {
            balances.yastasTerminal = (balances.yastasTerminal || 0) - (finalAmount * multiplier); // movimiento inverso
          }
        }
      }
      if (srv === 'banorte') balances.banorte = (balances.banorte || 0) + (finalAmount * multiplier);
      const meliSaldoAntes = balances.meli || 0;
      if (srv === 'meli') {
        const meliModo = document.getElementById('op-modo-meli-val').value;
        if (meliModo === 'tienda') { // Tienda Express (Efectivo)
          if (isIngreso) {
            balances.meli = (balances.meli || 0) - finalAmount;
            balances.yastasEfectivo = (balances.yastasEfectivo || 0) + finalAmount;
          } else {
            balances.meli = (balances.meli || 0) + finalAmount;
            balances.yastasEfectivo = (balances.yastasEfectivo || 0) - finalAmount;
          }
        } else { // Venta Negocio (Terminal Manual)
          balances.meli = (balances.meli || 0) + (finalAmount * multiplier);
        }
      }
      const meliSaldoDespues = balances.meli || 0;
      if (srv === 'tconecta') {
        const isRecargaTConectaTerminal = (currentOpType === 'ingreso' && document.getElementById('op-metodo-recarga-val') && document.getElementById('op-metodo-recarga-val').value === 'terminal');
        
        if (isIngreso) {
          // Toda recarga emite tiempo aire: descuenta de Terminal T-Conecta
          balances.tconectaTerminal = (balances.tconectaTerminal || 0) - finalAmount;
          if (!isRecargaTConectaTerminal) {
            // Recarga en Efectivo: El pago físico entra a la charola de Yastás
            balances.yastasEfectivo = (balances.yastasEfectivo || 0) + finalAmount;
          } else {
            // Recarga con Tarjeta: El cobro electrónico suma a la Cuenta Banamex
            balances.banamex = (balances.banamex || 0) + finalAmount;
          }
        } else {
          // Retiro de Efectivo (con Tarjeta): Disminuye charola de Yastas e incrementa Banamex
          balances.yastasEfectivo = (balances.yastasEfectivo || 0) - finalAmount;
          balances.banamex = (balances.banamex || 0) + finalAmount;
        }
      }
      
      // Transferencia: va al saldo terminal de Yastas (electrónico, no charola)
      if (srv === 'transferencia') {
        balances.transferencia = (balances.transferencia || 0) + (finalAmount * multiplier);
        balances.yastasTerminal = (balances.yastasTerminal || 0) + (finalAmount * multiplier);
      }

      if (srv === 'bbva') {
        balances.bbva = (balances.bbva || 0) + finalAmount; // Aumenta el acumulado depositado a BBVA hoy
        balances.yastasTerminal = (balances.yastasTerminal || 0) + finalAmount; // Se recupera saldo digital en Yastas Terminal
        balances.yastasEfectivo = (balances.yastasEfectivo || 0) - finalAmount; // Disminuye el efectivo físico de la caja
      }

      // Capital / Fondo: efectivo físico afecta balance de capital
      if (srv === 'capital') {
        if (typeof balances.capital === 'undefined') balances.capital = 0;
        balances.capital += (finalAmount * multiplier);
        // Como es retiro físico, disminuye también el efectivo en caja y el capital en efectivo
        balances.capitalEfectivo = (balances.capitalEfectivo || 0) + (finalAmount * multiplier);
        balances.yastasEfectivo = (balances.yastasEfectivo || 0) + (finalAmount * multiplier);
      }

      // Vales: apartado 100% autónomo -- solo suma un total digital del día, no toca
      // el inventario físico de la charola ni ningún otro saldo (confirmado con el usuario).
      if (srv === 'vales') {
        balances.vales = (balances.vales || 0) + finalAmount;
      }

      DB.set('balances', balances);

      // 3. Escribir en la bitácora con desglose de piezas
      let piecesObj = null;
      if (srv === 'cambio') {
        piecesObj = {};
        const inputsLeft = document.querySelectorAll('.denom-input-field[id^="dash-"]');
        inputsLeft.forEach(inp => {
          const denom = parseFloat(inp.getAttribute('data-denom'));
          const cant = parseInt(inp.value) || 0;
          if (cant > 0) {
            piecesObj[denom] = (piecesObj[denom] || 0) + cant;
          }
        });

        const idsMap = {
          'cambio-out-1000': 1000,
          'cambio-out-500': 500,
          'cambio-out-200': 200,
          'cambio-out-100': 100,
          'cambio-out-50': 50,
          'cambio-out-20': 20,
          'cambio-out-m10': 10,
          'cambio-out-m5': 5,
          'cambio-out-m2': 2,
          'cambio-out-m1': 1,
          'cambio-out-m05': 0.5
        };
        Object.keys(idsMap).forEach(id => {
          const denom = idsMap[id];
          const cantOut = parseInt(document.getElementById(id).value) || 0;
          if (cantOut > 0) {
            piecesObj[denom] = (piecesObj[denom] || 0) - cantOut;
          }
        });
        
        let allZero = true;
        Object.keys(piecesObj).forEach(k => {
          if (piecesObj[k] !== 0) allZero = false;
        });
        if (allZero) piecesObj = null;
      } else if (isRedeposito) {
        piecesObj = {};
        const inputs = document.querySelectorAll('.denom-input-field[id^="dash-"]');
        inputs.forEach(inp => {
          const denom = parseFloat(inp.getAttribute('data-denom'));
          const cant = parseInt(inp.value) || 0;
          if (cant > 0) {
            if (redepDiff > 0) {
              piecesObj[denom] = cant;
            } else if (redepDiff < 0) {
              piecesObj[denom] = -cant;
            }
          }
        });
        if (Object.keys(piecesObj).length === 0) {
          piecesObj = null;
        }
      } else if (!isManualAmount) {
        piecesObj = {};

        // Si es retiro sugerido, usar las piezas del algoritmo
        if (hasRetiroAsistido && currentModoRetiro === 'sugerido' && currentSugerenciaRetiro) {
          Object.keys(currentSugerenciaRetiro).forEach(denomStr => {
            const denom = parseFloat(denomStr);
            const cant = currentSugerenciaRetiro[denomStr] || 0;
            if (cant > 0) {
              piecesObj[denom] = -cant; // Negativo: salen de caja
            }
          });
        } else {
          // Captura normal (charola manual)
          const inputs = document.querySelectorAll('.denom-input-field[id^="dash-"]');
          inputs.forEach(inp => {
            const denom = parseFloat(inp.getAttribute('data-denom'));
            let cant = parseInt(inp.value) || 0;

            if (hasRetiroAsistido && currentModoRetiro === 'manual') {
              let netCant = -cant;
              const devQty = currentDevolucionRetiro[String(denom)] || 0;
              netCant += devQty;
              if (netCant !== 0) {
                piecesObj[denom] = netCant;
              }
            } else {
              if (hasCambio && currentSugerenciaCambio && currentSugerenciaCambio[denom]) {
                cant -= currentSugerenciaCambio[denom];
              }

              if (cant !== 0) {
                piecesObj[denom] = cant;
              }
            }
          });
        }

        if (Object.keys(piecesObj).length === 0) {
          piecesObj = null;
        }
      }

      let detText = '';
      if (srv === 'banorte') {
        if (isIngreso) {
          detText = commissionText;
        } else {
          const motivo = document.getElementById('op-motivo-capital').value.trim();
          detText = `Retiro. Motivo: ${motivo}. Monto: ${fmt.format(finalAmount)}`;
        }
      } else if (srv === 'transferencia') {
        const concepto = document.getElementById('op-concepto-transferencia').value.trim();
        detText = `Concepto: ${concepto}. Monto: ${fmt.format(finalAmount)}`;
      } else if (srv === 'vales') {
        const nombreVale = document.getElementById('op-nombre-vale').value.trim();
        detText = `Vale recibido de: ${nombreVale}. Monto: ${fmt.format(finalAmount)}`;
      } else if (srv === 'capital') {
        const motivo = document.getElementById('op-motivo-capital').value.trim();
        detText = `Motivo: ${motivo}. Monto: ${fmt.format(finalAmount)}`;
      } else if (srv === 'caja') {
        const ubicacion = document.getElementById('op-ubicacion-boveda').value.trim();
        if (isIngreso) {
          detText = `Enviado de Caja a Bóveda. Destino: ${ubicacion}. Monto: ${fmt.format(finalAmount)}`;
        } else {
          detText = `Retirado de Bóveda a Caja. Origen: ${ubicacion}. Monto: ${fmt.format(finalAmount)}`;
        }
      } else if (srv === 'meli') {
        const meliModo = document.getElementById('op-modo-meli-val').value;
        if (meliModo === 'tienda') {
          detText = `Tienda Express. Monto: ${fmt.format(finalAmount)}`;
        } else {
          detText = `Venta Negocio (Terminal). Monto: ${fmt.format(finalAmount)}`;
        }
      } else if (srv === 'cambio') {
        let inParts = [];
        let outParts = [];
        
        const inputsLeft = document.querySelectorAll('.denom-input-field[id^="dash-"]');
        inputsLeft.forEach(inp => {
          const denom = parseFloat(inp.getAttribute('data-denom'));
          const cant = parseInt(inp.value) || 0;
          if (cant > 0) {
            inParts.push(`${cant}x${denom === 0.5 ? '50¢' : '$' + denom}`);
          }
        });

        const idsMap = {
          'cambio-out-1000': 1000,
          'cambio-out-500': 500,
          'cambio-out-200': 200,
          'cambio-out-100': 100,
          'cambio-out-50': 50,
          'cambio-out-20': 20,
          'cambio-out-m10': 10,
          'cambio-out-m5': 5,
          'cambio-out-m2': 2,
          'cambio-out-m1': 1,
          'cambio-out-m05': 0.5
        };
        Object.keys(idsMap).forEach(id => {
          const denom = idsMap[id];
          const cantOut = parseInt(document.getElementById(id).value) || 0;
          if (cantOut > 0) {
            outParts.push(`${cantOut}x${denom === 0.5 ? '50¢' : '$' + denom}`);
          }
        });
        
        detText = `Cambio de efectivo. Recibido: ${inParts.join(', ')} | Entregado: ${outParts.join(', ')}`;
      } else if (hasCambio && currentSugerenciaCambio) {
        let changeTextParts = [];
        Object.keys(currentSugerenciaCambio).forEach(d => {
          const cant = currentSugerenciaCambio[d] || 0;
          if (cant > 0) {
            const label = parseFloat(d) === 0.5 ? '50¢' : '$' + d;
            changeTextParts.push(`${cant}x${label}`);
          }
        });
        const opLabelText = isRecarga ? 'Recarga' : 'Depósito';
        const partsFormatted = changeTextParts.length > 0 ? ` (${changeTextParts.join(', ')})` : '';
        detText = `${opLabelText} de ${fmt.format(finalAmount)}. Recibido: ${fmt.format(totalSum)}. Cambio: ${fmt.format(totalSum - finalAmount)}${partsFormatted}.`;
      } else if (isRecarga) {
        const recargaMetodo = document.getElementById('op-metodo-recarga-val') ? document.getElementById('op-metodo-recarga-val').value : 'efectivo';
        const metodoLabel = recargaMetodo === 'efectivo' ? 'Efectivo' : 'Pago a Terminal';
        detText = `Recarga Telefónica. Método: ${metodoLabel}. Monto: ${fmt.format(finalAmount)}`;
      } else {
        detText = `Monto de operación: ${fmt.format(finalAmount)}`;
      }
      
      if (srv === 'tconecta') {
        if (currentOpType === 'ingreso') {
          const isRecargaTConectaTerminal = (document.getElementById('op-metodo-recarga-val') && document.getElementById('op-metodo-recarga-val').value === 'terminal');
          if (isRecargaTConectaTerminal) {
            detText = `Recarga T-Conecta con Tarjeta. Monto: ${fmt.format(finalAmount)}. Destino: Cuenta Banamex`;
          } else {
            detText = `Recarga T-Conecta en Efectivo. Monto: ${fmt.format(finalAmount)}`;
          }
        } else if (currentOpType === 'salida') {
          detText = `Retiro T-Conecta con Tarjeta. Monto: ${fmt.format(finalAmount)}. Destino: Cuenta Banamex`;
        }
      }

      const isRetiroGetnetLog = (srv === 'yastas' && currentOpType === 'salida' && !isRedeposito && !isRecarga && currentTipoRetiroYastas === 'getnet');
      if (isRetiroGetnetLog) {
        detText = `Retiro Getnet. Monto: ${fmt.format(finalAmount)}`;
      }

      const recargaMetodo = document.getElementById('op-metodo-recarga-val') ? document.getElementById('op-metodo-recarga-val').value : 'efectivo';
      let logAmount = srv === 'cambio' ? 0 : (isRecarga ? (recargaMetodo === 'efectivo' ? finalAmount : 0) : finalAmount * multiplier);
      let logCategory = srv === 'cambio' ? 'Cambio' : (isRecarga ? 'YASTAS_RECARGA' : srv.toUpperCase());

      if (srv === 'tconecta') {
        if (currentOpType === 'ingreso') {
          const isRecargaTConectaTerminal = (document.getElementById('op-metodo-recarga-val') && document.getElementById('op-metodo-recarga-val').value === 'terminal');
          logCategory = isRecargaTConectaTerminal ? 'TCONECTA_RECARGA_TARJETA' : 'TCONECTA_RECARGA_EFECTIVO';
        } else {
          logCategory = 'TCONECTA_RETIRO';
        }
      }

      if (srv === 'capital') {
        logCategory = 'CAPITAL_RETIRO';
      }

      if (isRetiroGetnetLog) {
        logCategory = 'YASTAS_GETNET';
      }
      
      let opText = currentOpType.toUpperCase();
      if (srv === 'yastas') {
        opText = currentOpType === 'ingreso' ? 'DEPÓSITO' : (currentOpType === 'recarga' ? 'RECARGA' : 'RETIRO');
      } else if (srv === 'tconecta') {
        opText = currentOpType === 'ingreso' ? 'RECARGA' : 'RETIRO';
      } else if (srv === 'capital') {
        opText = 'RETIRO';
      }
      let logDetails = srv === 'cambio' ? detText : `Op: ${opText}. ${detText}`;

      let redepExtraData = null;
      if (isRedeposito) {
        logAmount = totalDeposito - totalRetiros;
        logCategory = "RE-DEPÓSITO";
        
        const retirosStr = redepositoRetiros.map(r => fmt.format(r)).join(' + ');
        logDetails = `Operación Combinada Yastas. Retiros virtuales: ${retirosStr} (Total Retiros: ${fmt.format(totalRetiros)}) | Depósito deseado: ${fmt.format(totalDeposito)} | Recibido en charola: ${fmt.format(charolaRedepSum)}${montoCambioRedep > 0 ? ` | Cambio entregado: ${fmt.format(montoCambioRedep)}` : ''}`;
        
        redepExtraData = {
          retiros: [...redepositoRetiros],
          deposito: totalDeposito,
          efectivoRecibido: charolaRedepSum,
          cambioEntregado: montoCambioRedep,
          inventarioDelta: Object.fromEntries(Object.entries(redepInventarioDelta).filter(([, v]) => v !== 0))
        };
        
        // Resetear estado de redeposito
        redepositoRetiros = [];
        redepositoCambioManualPiezas = {};
        const inputDep = document.getElementById('redep-monto-deposito');
        if (inputDep) inputDep.value = '';
        renderListaRetiros();
        calcularDiferenciaRedeposito();
      }
      
      // Historial de saldo Meli (antes / después de cada operación)
      if (srv === 'meli' && !redepExtraData) {
        const meliModoHist = document.getElementById('op-modo-meli-val').value;
        const meliMotivoHist = (meliModoHist === 'tienda') ? (isIngreso ? 'Depósito (Tienda)' : 'Retiro (Tienda)') : 'Venta Negocio';
        redepExtraData = { meliHistorial: { antes: meliSaldoAntes, despues: meliSaldoDespues, base: balances.meliBase || 0, motivo: meliMotivoHist } };
      }

      registrarMovimientoBitacora(opName, logCategory, logAmount, logDetails, piecesObj, redepExtraData);

      mostrarToast("Transacción registrada y autorizada con éxito.", "success");
      cargarSaldosDigitales();
      cargarBitacora();
      limpiarDesglose();
    }

    // === EDICIÓN MANUAL DE MONTOS (Siempre activo para Meli y Banorte, incluso con turno cerrado) ===
    function solicitarEdicionMonto(account) {
      if (account !== 'meli' && account !== 'banorte') {
        mostrarToast("Solo se permite editar los valores de Meli y Banorte.", "error");
        return;
      }
      const balances = DB.get('balances', {});
      const actualVal = balances[account] || 0;

      window.edicionBaseMonto = actualVal;

      document.getElementById('edicion-cuenta-nombre').value = account;
      document.getElementById('edicion-monto-input').value = actualVal;
      document.getElementById('edicion-modal-desc').innerText = `Ajuste manual del saldo de ${account.toUpperCase()}. Valor actual: ${fmt.format(actualVal)}.`;
      
      const meliBaseContainer = document.getElementById('edicion-meli-base-container');
      if (meliBaseContainer) {
        if (account === 'meli') {
          meliBaseContainer.classList.remove('hidden');
          document.getElementById('edicion-meli-base-input').value = balances.meliBase || 0;
        } else {
          meliBaseContainer.classList.add('hidden');
        }
      }

      // Motivo del ajuste (solo Meli): Corrección / Retiro / Depósito. Siempre abre en Corrección.
      const motivoContainer = document.getElementById('edicion-meli-motivo-container');
      const motivoSelect = document.getElementById('edicion-meli-motivo');
      const motivoMontoContainer = document.getElementById('edicion-meli-monto-container');
      const motivoMontoInput = document.getElementById('edicion-meli-monto-input');
      if (motivoSelect) motivoSelect.value = 'correccion';
      if (motivoMontoInput) motivoMontoInput.value = '';
      if (motivoMontoContainer) motivoMontoContainer.classList.add('hidden');
      if (motivoContainer) motivoContainer.classList.toggle('hidden', account !== 'meli');
      document.getElementById('edicion-monto-input').readOnly = false;
      
      document.getElementById('modal-edicion').classList.remove('hidden');
    }

    function cerrarModalEdicion() {
      document.getElementById('modal-edicion').classList.add('hidden');
    }

    function cambiarMotivoEdicionMeli() {
      const motivo = document.getElementById('edicion-meli-motivo').value;
      const esMovimiento = motivo !== 'correccion';
      const montoInput = document.getElementById('edicion-monto-input');
      document.getElementById('edicion-meli-monto-container').classList.toggle('hidden', !esMovimiento);
      document.getElementById('edicion-meli-monto-input').value = '';
      montoInput.readOnly = esMovimiento;
      montoInput.value = window.edicionBaseMonto || 0;
    }

    function actualizarSaldoDesdeMotivoMeli() {
      const base = window.edicionBaseMonto || 0;
      const motivo = document.getElementById('edicion-meli-motivo').value;
      const monto = parseFloat(document.getElementById('edicion-meli-monto-input').value) || 0;
      const nuevo = motivo === 'retiro' ? base - monto : base + monto;
      document.getElementById('edicion-monto-input').value = (Math.round(nuevo * 100) / 100).toFixed(2);
    }

    function guardarEdicionMonto() {
      const account = document.getElementById('edicion-cuenta-nombre').value;
      const newVal = parseFloat(document.getElementById('edicion-monto-input').value);
      const motivo = (account === 'meli') ? document.getElementById('edicion-meli-motivo').value : 'correccion';
      const montoMov = (account === 'meli') ? (parseFloat(document.getElementById('edicion-meli-monto-input').value) || 0) : 0;

      if (account === 'meli' && motivo !== 'correccion') {
        if (!(montoMov > 0)) {
          mostrarToast("Ingrese el monto del movimiento.", "error");
          return;
        }
        if (motivo === 'retiro' && montoMov > (window.edicionBaseMonto || 0)) {
          mostrarToast("El retiro no puede ser mayor al saldo actual de Meli.", "error");
          return;
        }
      }

      if (isNaN(newVal) || newVal < 0) {
        mostrarToast("Ingrese un monto numérico válido.", "error");
        return;
      }

      let newBaseVal = 0;
      if (account === 'meli') {
        newBaseVal = parseFloat(document.getElementById('edicion-meli-base-input').value);
        if (isNaN(newBaseVal) || newBaseVal < 0) {
          mostrarToast("Ingrese un monto base de referencia válido.", "error");
          return;
        }
      }

      cerrarModalEdicion();

      abrirPINModal(`Ajuste de Saldo: ${account.toUpperCase()}`, (opName) => {
        const balances = DB.get('balances', {});
        const oldVal = balances[account] || 0;
        let finalVal = newVal;
        if (account === 'meli' && motivo !== 'correccion') {
          // Retiro / Depósito: se aplica sobre el saldo vigente al momento de firmar (100% digital, sin efectivo)
          finalVal = Math.round((motivo === 'retiro' ? oldVal - montoMov : oldVal + montoMov) * 100) / 100;
          if (finalVal < 0) {
            mostrarToast("El retiro no puede ser mayor al saldo actual de Meli.", "error");
            return;
          }
        }
        balances[account] = finalVal;
        if (account === 'meli') {
          balances.meliBase = newBaseVal;
        }
        DB.set('balances', balances);

        const category = `AJUSTE_${account.toUpperCase()}`;
        let detMsg = `Ajuste manual. Anterior: ${fmt.format(oldVal)} -> Nuevo: ${fmt.format(finalVal)}`;
        let extra = null;

        if (account === 'meli') {
          const etiqueta = { correccion: 'Corrección', retiro: 'Retiro', deposito: 'Depósito' }[motivo];
          detMsg = (motivo === 'correccion')
            ? `Corrección de saldo. Anterior: ${fmt.format(oldVal)} -> Nuevo: ${fmt.format(finalVal)}`
            : `${etiqueta} digital de ${fmt.format(montoMov)}. Anterior: ${fmt.format(oldVal)} -> Nuevo: ${fmt.format(finalVal)}`;
          detMsg += ` | Base: ${fmt.format(newBaseVal)}`;
          extra = { meliHistorial: { antes: oldVal, despues: finalVal, base: newBaseVal, motivo: etiqueta } };
        }

        registrarMovimientoBitacora(opName, category, Math.round((finalVal - oldVal) * 100) / 100, detMsg, null, extra);

        mostrarToast("Saldo modificado con éxito.", "success");
        cargarSaldosDigitales();
        cargarBitacora();
      });
    }

    // === CONSULTA EN TIEMPO REAL DE GANANCIAS DEL DÍA (API MERCADO PAGO) ===
    // Mercado Pago se consulta a través de /api/mp (función de Vercel): el token vive en el servidor, no aquí.
    // Cada equipo captura una sola vez la clave del proxy (variable MP_PROXY_KEY en Vercel).
    async function meliApiFetch(tipo, params = {}) {
      const leerClave = () => { try { return localStorage.getItem('caja_mp_proxy_key') || ''; } catch (e) { return ''; } };
      const pedir = () => fetch(`/api/mp?${new URLSearchParams({ tipo, ...params })}`, { headers: { 'x-caja-key': leerClave() } });
      let res = await pedir();
      // La clave se pide una sola vez por carga de página para no interrumpir con cada consulta automática.
      if (res.status === 401 && !window._meliClavePedida) {
        window._meliClavePedida = true;
        const clave = prompt('Clave de acceso a Mercado Pago para este equipo (se pide una sola vez):');
        if (clave && clave.trim()) {
          try { localStorage.setItem('caja_mp_proxy_key', clave.trim()); } catch (e) {}
          res = await pedir();
        }
      }
      return res;
    }
    let meliApiPollingIniciado = false;

    // Lo que falta sumar de una ganancia de Mercado Pago. Mercado Pago sube el monto de la ganancia alrededor de una hora
    // después de reportarla: meliGananciaMontos guarda lo ya sumado por pago y solo se suma la diferencia, una sola vez.
    // Una ganancia procesada antes de existir ese registro cuenta como sumada completa (el saldo se cuadró a mano el 28 oct).
    function meliGananciaPendiente(balances, pid, monto) {
      const montos = balances.meliGananciaMontos || {};
      if (montos[pid] !== undefined) return Math.round((monto - montos[pid]) * 100) / 100;
      return (balances.meliProcessedIds || []).map(String).includes(pid) ? 0 : monto;
    }

    async function consultarGananciasMeliApi(silencioso = true) {
      if (!navigator.onLine) return;
      try {
        const res = await meliApiFetch('pagos', { sort: 'date_created', criteria: 'desc', limit: '50' });
        if (!res.ok) return;
        const data = await res.json();
        const results = Array.isArray(data.results) ? data.results : [];

        const now = new Date();
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

        const balances = DB.get('balances', {});
        let huboCambio = false;

        // Calibración inicial única al estado real proyectado (Terminal: $12,129.00 | Fondo Base: $12,179.00 -> Estado: -$50.00)
        if (!balances.meliCalibracion20261026) {
          if (Math.round(balances.meli || 0) === 12106 && Math.round(balances.meliBase || 0) === 12130) {
            balances.meli = 12129;
            balances.meliBase = 12179;
          }
          const initialIds = Array.isArray(balances.meliProcessedIds) ? [...balances.meliProcessedIds] : [];
          results.forEach(p => {
            if (!p || !p.id) return;
            const isGan = (p.accounts_info && p.accounts_info.type === 'cashbacks') ||
                          (p.point_of_interaction && p.point_of_interaction.type === 'CASHBACKS') ||
                          (p.description && /ganancia|cashback|recompensa/i.test(p.description));
            if (isGan && !initialIds.includes(String(p.id))) {
              initialIds.push(String(p.id));
            }
          });
          balances.meliProcessedIds = initialIds.slice(-200);
          balances.meliCalibracion20261026 = true;
          huboCambio = true;
        }

        const processedIds = Array.isArray(balances.meliProcessedIds) ? [...balances.meliProcessedIds] : [];
        const gananciaMontos = { ...(balances.meliGananciaMontos || {}) };
        let sumaGananciaHoy = 0;

        // Recorrer de más antiguo a más reciente para aplicar nuevas ganancias en orden cronológico
        const chronological = [...results].reverse();
        chronological.forEach(p => {
          if (!p || p.status !== 'approved' || !p.date_created) return;
          const d = new Date(p.date_created);
          if (isNaN(d.getTime())) return;
          const pDateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

          const isGanancia = (p.accounts_info && p.accounts_info.type === 'cashbacks') ||
                             (p.point_of_interaction && p.point_of_interaction.type === 'CASHBACKS') ||
                             (p.description && /ganancia|cashback|recompensa/i.test(p.description));
          if (!isGanancia) return;

          const monto = Math.round((parseFloat(p.transaction_amount) || 0) * 100) / 100;
          if (pDateStr === todayStr) {
            sumaGananciaHoy += monto;
          }

          const pid = String(p.id);
          if (monto <= 0 || pDateStr < '2026-10-26') return;
          if (!processedIds.includes(pid)) {
            balances.meli = Math.round(((balances.meli || 0) + monto) * 100) / 100;
            balances.meliBase = Math.round(((balances.meliBase || 0) + monto) * 100) / 100;
            processedIds.push(pid);
            gananciaMontos[pid] = monto;
            huboCambio = true;
            return;
          }
          // Ya sumada: si Mercado Pago cambió el monto, se corrige sola con la diferencia (sin renglón en la bitácora,
          // igual que la ganancia original).
          const pendiente = meliGananciaPendiente({ meliGananciaMontos: gananciaMontos, meliProcessedIds: processedIds }, pid, monto);
          if (pendiente) {
            balances.meli = Math.round(((balances.meli || 0) + pendiente) * 100) / 100;
            balances.meliBase = Math.round(((balances.meliBase || 0) + pendiente) * 100) / 100;
          }
          if (gananciaMontos[pid] !== monto) {
            gananciaMontos[pid] = monto;
            huboCambio = true;
          }
        });

        // Comisión real de las ventas con Point: a la cuenta llega el neto, pero la venta se registró por el bruto.
        // Solo con el cobro que reporta Mercado Pago (nunca un porcentaje estimado) y solo si la venta está en la bitácora.
        const r2 = (n) => Math.round((parseFloat(n) || 0) * 100) / 100;
        const comisionIds = Array.isArray(balances.meliComisionIds) ? balances.meliComisionIds.map(String) : [];
        const comisionLogs = Array.isArray(balances.meliComisionLogs) ? balances.meliComisionLogs.map(String) : [];
        const comisiones = [];
        chronological.forEach(p => {
          if (!p || p.status !== 'approved' || p.operation_type !== 'pos_payment' || !p.date_created) return;
          const pid = String(p.id);
          if (comisionIds.includes(pid) || r2(p.transaction_amount_refunded) > 0) return;
          const d = new Date(p.date_created);
          if (isNaN(d.getTime())) return;
          const pDateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          if (pDateStr < '2026-10-26') return;
          const bruto = r2(p.transaction_amount), neto = r2((p.transaction_details || {}).net_received_amount);
          if (!neto || neto >= bruto) return; // el cobro todavía no aparece
          const venta = encCargarCajaDelDia(pDateStr).find(l => (l.category || '').toUpperCase() === 'MELI' && /venta negocio/i.test(l.details || '')
            && r2(l.amount) === bruto && !comisionLogs.includes(String(l.id)) && Math.abs(new Date(l.timestamp).getTime() - d.getTime()) <= 60 * 60000);
          if (!venta) return;
          comisionIds.push(pid); comisionLogs.push(String(venta.id));
          comisiones.push({ idPago: pid, bruto, neto, comision: r2(bruto - neto), logVenta: String(venta.id) });
        });
        let logComision = null;
        if (comisiones.length) {
          const total = r2(comisiones.reduce((t, c) => t + c.comision, 0));
          const antes = r2(balances.meli);
          balances.meli = r2(antes - total);
          balances.meliComisionIds = comisionIds.slice(-200);
          balances.meliComisionLogs = comisionLogs.slice(-200);
          huboCambio = true;
          logComision = {
            amount: -total,
            details: `Comisión Mercado Pago (ventas con Point): ${comisiones.map(c => `venta ${fmt.format(c.bruto)}, llegó ${fmt.format(c.neto)}, cobro −${fmt.format(c.comision)} (pago ${c.idPago})`).join('; ')}. Anterior: ${fmt.format(antes)} -> Nuevo: ${fmt.format(balances.meli)} | Base: ${fmt.format(balances.meliBase || 0)}`,
            extra: { meliHistorial: { antes, despues: balances.meli, base: balances.meliBase || 0, motivo: 'Comisión' }, meliComision: comisiones },
          };
        }

        sumaGananciaHoy = Math.round(sumaGananciaHoy * 100) / 100;
        const prevVal = balances.meliGananciaDia || 0;
        const prevFecha = balances.meliGananciaFecha || '';

        if (huboCambio || prevVal !== sumaGananciaHoy || prevFecha !== todayStr) {
          balances.meliGananciaDia = sumaGananciaHoy;
          balances.meliGananciaFecha = todayStr;
          balances.meliProcessedIds = processedIds.slice(-200);
          balances.meliGananciaMontos = Object.fromEntries(balances.meliProcessedIds.map(String)
            .filter(pid => gananciaMontos[pid] !== undefined).map(pid => [pid, gananciaMontos[pid]]));
          DB.set('balances', balances);
          if (logComision) {
            registrarMovimientoBitacora('Sistema', 'AJUSTE_MELI', logComision.amount, logComision.details, null, logComision.extra);
            if (typeof cargarBitacora === 'function') cargarBitacora();
          }
          if (typeof cargarSaldosDigitales === 'function') {
            cargarSaldosDigitales();
          } else if (typeof actualizarTotalizadorBar === 'function') {
            actualizarTotalizadorBar();
          }
        }

        if (!silencioso) {
          mostrarToast(`Meli sincronizado: Ganancia hoy +${fmt.format(sumaGananciaHoy)} | Terminal ${fmt.format(balances.meli || 0)}`, "success");
        }
      } catch (err) {
        console.warn("[Meli API] Error al consultar ganancias del día:", err);
      }
    }

    // Ganancias: consulta inmediata al seleccionar Meli (seleccionarServicioCard) y cada 3 minutos SOLO mientras Meli
    // siga seleccionado con turno abierto. El Encuadre Meli también consulta antes de comparar saldos.
    if (!meliApiPollingIniciado) {
      meliApiPollingIniciado = true;
      setInterval(() => {
        const st = DB.get('state', {});
        const srv = document.getElementById('op-service');
        if (st && st.session_active && srv && srv.value === 'meli') {
          consultarGananciasMeliApi(true);
        }
      }, 180000); // Cada 3 minutos en segundo plano sin recargar página
      setInterval(() => {
        const st = DB.get('state', {});
        const srv = document.getElementById('op-service');
        if (st && st.session_active && srv && srv.value === 'meli') consultarRendimientosGbm();
      }, 5 * 60000); // Rendimientos GBM: cada 5 min solo hasta leer el reporte del día (sin red antes de las 10:00 ni después)
    }

    // Rendimientos de GBM: Mercado Pago no los da en payments/search, solo en el reporte "Todas las transacciones"
    // (SETTLEMENT sin método de pago, llega de madrugada). De lunes a viernes desde las 10:00 el proxy pide UN reporte al
    // día y la caja revisa hasta que esté listo (~2 min); al leerlo deja de consultar hasta el siguiente día hábil
    // (meliGbmRevisado). Cada rendimiento nuevo sube Terminal y Fondo Base juntos (no mueve el Sobrante), sin renglón en
    // la bitácora, y queda en meliGbmIds para que ninguna PC lo sume dos veces. Lo anterior al último cuadre de saldo no
    // se toma: el cuadre ya lo absorbió.
    const MELI_GBM_DESDE = '2026-10-31';
    async function consultarRendimientosGbm() {
      if (!navigator.onLine) return;
      const ahora = new Date();
      const fechaLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const hoy = fechaLocal(ahora);
      if (ahora.getDay() === 0 || ahora.getDay() === 6 || ahora.getHours() < 10) return;
      const previo = DB.get('balances', {}) || {};
      if (previo.meliGbmRevisado === hoy || previo.meliGbmFecha === hoy) return; // el reporte de hoy ya se leyó
      const hace5 = fechaLocal(new Date(ahora.getTime() - 5 * 86400000));
      const desde = hace5 > MELI_GBM_DESDE ? hace5 : MELI_GBM_DESDE;
      try {
        const res = await meliApiFetch('gbm', { desde });
        if (!res.ok) return;
        const datos = await res.json();
        const rendimientos = Array.isArray(datos.rendimientos) ? datos.rendimientos : [];
        const balances = DB.get('balances', {});
        const ids = (balances.meliGbmIds || []).map(String);
        const cuadres = balances.meliRendimientos || [];
        const corte = cuadres.length ? new Date(cuadres[cuadres.length - 1].ts).getTime() : 0;
        const nuevos = [];
        let suma = 0, deHoy = 0, llegoHoy = false;
        rendimientos.forEach((r) => {
          const monto = Math.round((parseFloat(r.monto) || 0) * 100) / 100;
          const fecha = String(r.fecha || '').slice(0, 10);
          if (monto <= 0 || fecha < MELI_GBM_DESDE) return;
          if (fecha === hoy) { llegoHoy = true; deHoy += monto; }
          const clave = `${r.id}|${monto}`;
          if (ids.includes(clave) || nuevos.includes(clave) || new Date(r.fecha).getTime() <= corte) return;
          nuevos.push(clave);
          suma += monto;
        });
        suma = Math.round(suma * 100) / 100;
        const leyoHoy = !!(datos.reporte && !datos.pendiente && fechaLocal(new Date(datos.reporte.generado)) === hoy);
        if (!nuevos.length && !llegoHoy && !leyoHoy) return;
        if (leyoHoy) balances.meliGbmRevisado = hoy;
        if (suma) {
          balances.meli = Math.round(((balances.meli || 0) + suma) * 100) / 100;
          balances.meliBase = Math.round(((balances.meliBase || 0) + suma) * 100) / 100;
        }
        balances.meliGbmIds = [...ids, ...nuevos].slice(-200);
        if (llegoHoy) {
          balances.meliGbmDia = Math.round(deHoy * 100) / 100;
          balances.meliGbmFecha = hoy;
        }
        DB.set('balances', balances);
        if (typeof cargarSaldosDigitales === 'function') cargarSaldosDigitales();
      } catch (err) {
        console.warn('[Meli API] Error al consultar rendimientos GBM:', err);
      }
    }

    // === RETIROS BBVA DEL DÍA ===
    function abrirRetirosBBVA() {
      const modal = document.getElementById('modal-retiros-bbva');
      const lista = document.getElementById('bbva-retiros-lista');
      const vacio = document.getElementById('bbva-retiros-vacio');
      const totalEl = document.getElementById('bbva-retiros-total');
      if (!modal || !lista) return;

      // Obtener fecha de hoy
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;

      // Filtrar logs de la sesión activa que sean de BBVA (salidas/retiros)
      const sessionLogs = DB.get('logs', []) || [];
      const bbvaLogs = sessionLogs.filter(log => {
        if (!log || !log.category) return false;
        const cat = log.category.toUpperCase();
        return cat === 'BBVA' && (log.amount || 0) < 0;
      });

      lista.innerHTML = '';

      if (bbvaLogs.length === 0) {
        lista.classList.add('hidden');
        vacio.classList.remove('hidden');
        totalEl.textContent = '$0.00';
      } else {
        lista.classList.remove('hidden');
        vacio.classList.add('hidden');

        let totalRetirado = 0;

        bbvaLogs.forEach(log => {
          const monto = log.amount || 0;
          totalRetirado += monto; // monto ya es negativo

          // Formatear hora
          const timePart = log.time && typeof log.time === 'string' ? log.time.split(' ')[0] : '--:--';

          const row = document.createElement('div');
          row.className = 'flex items-center justify-between bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl p-3 gap-3 hover:bg-blue-50/30 dark:hover:bg-blue-900/20 transition duration-150';
          row.innerHTML = `
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950 flex items-center justify-center flex-shrink-0">
                <i data-lucide="arrow-up-right" class="w-4 h-4 text-rose-600 dark:text-rose-400"></i>
              </div>
              <div class="min-w-0">
                <p class="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">${log.details || 'Retiro BBVA'}</p>
                <p class="text-[10px] text-slate-400 font-mono">${timePart} &nbsp;·&nbsp; ${log.operator || 'Sistema'}</p>
              </div>
            </div>
            <div class="flex items-center gap-2 flex-shrink-0">
              <span class="text-sm font-black text-rose-600">${fmt.format(Math.abs(monto))}</span>
              <button onclick="solicitarBorradoRetiroBBVA(${log.id}, '${(log.details || 'Retiro BBVA').replace(/'/g, "\\'")}', ${Math.abs(monto)})"
                class="w-7 h-7 flex items-center justify-center rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-400 hover:text-rose-600 transition" title="Borrar este retiro">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          `;
          lista.appendChild(row);
        });

        totalEl.textContent = fmt.format(Math.abs(totalRetirado));
      }

      modal.classList.remove('hidden');
      lucide.createIcons();
    }

    function cerrarRetirosBBVA() {
      const modal = document.getElementById('modal-retiros-bbva');
      if (modal) modal.classList.add('hidden');
    }

    function solicitarBorradoRetiroBBVA(logId, descripcion, monto) {
      const desc = document.getElementById('bbva-borrar-desc');
      const idInput = document.getElementById('bbva-borrar-log-id');
      if (!desc || !idInput) return;

      desc.textContent = `¿Deseas borrar el retiro "${descripcion}" por ${fmt.format(monto)}? Esta acción requiere autorización y no se puede deshacer.`;
      idInput.value = logId;

      document.getElementById('modal-confirmar-borrar-bbva').classList.remove('hidden');
    }

    function cerrarConfirmarBorrarBBVA() {
      document.getElementById('modal-confirmar-borrar-bbva').classList.add('hidden');
    }

    function ejecutarBorradoRetiroBBVA() {
      const logId = parseInt(document.getElementById('bbva-borrar-log-id').value);

      // 1. Cerrar confirmación
      cerrarConfirmarBorrarBBVA();
      // 2. Cerrar también el modal de retiros para que el PIN quede al frente
      cerrarRetirosBBVA();

      abrirPINModal('Autorizar Borrado de Retiro BBVA', (opName) => {
        // Obtener fecha de hoy
        const now = new Date();
        const todayStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;

        // Buscar el log completo (necesitamos el campo pieces para revertir piezas físicas)
        const historical = DB.get('historical_logs_by_date', {}) || {};
        let montoRecuperado = 0;
        let piezasRecuperadas = null;
        let encontrado = false;

        if (Array.isArray(historical[todayStr])) {
          const idx = historical[todayStr].findIndex(l => l && l.id === logId);
          if (idx !== -1) {
            const logEntry = historical[todayStr][idx];
            montoRecuperado = logEntry.amount || 0;
            piezasRecuperadas = logEntry.pieces || null;
            historical[todayStr].splice(idx, 1);
            encontrado = true;
          }
        }

        if (!encontrado) {
          mostrarToast('No se encontró el registro. Puede que ya fue borrado.', 'warning');
          abrirRetirosBBVA(); // Reabrir el modal aunque no se encontró
          return;
        }

        DB.set('historical_logs_by_date', historical);

        // También eliminar del log de sesión activa
        const logs = DB.get('logs', []);
        const filteredLogs = logs.filter(l => l && l.id !== logId);
        DB.set('logs', filteredLogs);

        // ✅ Revertir piezas físicas al inventario de la caja
        if (piezasRecuperadas && typeof piezasRecuperadas === 'object') {
          const inventory = DB.get('inventory', {});
          Object.keys(piezasRecuperadas).forEach(denom => {
            const cantidad = piezasRecuperadas[denom];
            if (cantidad && cantidad !== 0) {
              inventory[denom] = (inventory[denom] || 0) + Math.abs(cantidad);
            }
          });
          DB.set('inventory', inventory);
        }

        // Revertir el saldo de BBVA, Yastas Terminal y Yastas Efectivo
        const balances = DB.get('balances', {});
        balances['bbva'] = (balances['bbva'] || 0) - Math.abs(montoRecuperado); // Resta del saldo acumulado de BBVA
        balances['yastasTerminal'] = (balances['yastasTerminal'] || 0) - Math.abs(montoRecuperado); // Resta del saldo recuperado de Yastas
        balances['yastasEfectivo'] = (balances['yastasEfectivo'] || 0) + Math.abs(montoRecuperado); // Devuelve el efectivo a la caja
        DB.set('balances', balances);

        // Registrar en bitácora
        const piezasStr = piezasRecuperadas
          ? Object.keys(piezasRecuperadas).map(d => `${piezasRecuperadas[d]}x$${d}`).join(', ')
          : 'sin desglose';
        registrarMovimientoBitacora(opName, 'BORRADO_BBVA', -montoRecuperado,
          `Retiro BBVA eliminado. Monto revertido: ${fmt.format(Math.abs(montoRecuperado))}. Piezas devueltas a caja: ${piezasStr}`);

        mostrarToast('Retiro BBVA eliminado. Piezas y saldo devueltos a caja.', 'success');
        cargarSaldosDigitales();

        // 3. Reabrir el modal de retiros con la lista actualizada
        abrirRetirosBBVA();
      });
    }


    // === BORRADO DE OPERACIONES DE YASTÁS (SOLO ADMINISTRADOR) ===
    // Solo se pueden borrar operaciones del TURNO ABIERTO: los saldos y el inventario actuales
    // corresponden a ese turno; un turno ya cerrado quedó asentado en su cierre.
    // Cada borrado exige el PIN de Administración (3 dígitos), no el PIN de cajero ni el maestro.
    const CATEGORIAS_YASTAS_BORRABLES = ['YASTAS', 'YASTAS_RECARGA', 'YASTAS_GETNET', 'RE-DEPÓSITO'];

    function esLogYastasBorrable(log) {
      return !!log && CATEGORIAS_YASTAS_BORRABLES.includes((log.category || '').toUpperCase());
    }

    function obtenerLogYastasBorrable(logId) {
      if (!sessionActive) return null;
      const log = (DB.get('logs', []) || []).find(l => l && String(l.id) === String(logId));
      return esLogYastasBorrable(log) ? log : null;
    }

    // Calcula qué hay que deshacer: deltas de saldos y de piezas. Es el espejo exacto de lo que
    // completarTransaccion() aplicó al registrar la operación.
    function calcularReversoOperacionYastas(log) {
      const cat = (log.category || '').toUpperCase();
      const monto = parseFloat(log.amount) || 0;
      const saldos = { yastasEfectivo: 0, yastasTerminal: 0, yastasGetnet: 0 };
      let piezas = log.pieces || {};

      if (cat === 'YASTAS' || cat === 'YASTAS_RECARGA') {
        // Al registrar: efectivo += monto, terminal -= monto (recarga pagada con terminal registra monto 0).
        saldos.yastasEfectivo = -monto;
        saldos.yastasTerminal = monto;
      } else if (cat === 'YASTAS_GETNET') {
        // Al registrar: efectivo += monto (negativo) y Getnet += |monto|; no toca Terminal Yastás.
        saldos.yastasEfectivo = -monto;
        saldos.yastasGetnet = -Math.abs(monto);
      } else if (cat === 'RE-DEPÓSITO') {
        const extra = log.extraData || log.redepExtraData;
        if (!extra || !extra.inventarioDelta) {
          return { error: 'Este re-depósito es anterior a la función de borrado y no guardó el desglose real de piezas; no se puede revertir automáticamente.' };
        }
        // Al registrar: efectivo += (recibido - cambio entregado), terminal -= monto.
        saldos.yastasEfectivo = -((extra.efectivoRecibido || 0) - (extra.cambioEntregado || 0));
        saldos.yastasTerminal = monto;
        piezas = extra.inventarioDelta;
      } else {
        return { error: 'Esta operación no se puede borrar.' };
      }
      return { saldos, piezas };
    }

    function quitarLogLocal(logId) {
      const idStr = String(logId);
      let encontrado = false;

      const logs = DB.get('logs', []) || [];
      const logsRestantes = logs.filter(l => !(l && String(l.id) === idStr));
      if (logsRestantes.length !== logs.length) {
        encontrado = true;
        DB.set('logs', logsRestantes);
      }

      const historical = DB.get('historical_logs_by_date', {}) || {};
      let historicoCambio = false;
      Object.keys(historical).forEach(fecha => {
        if (!Array.isArray(historical[fecha])) return;
        const restantes = historical[fecha].filter(l => !(l && String(l.id) === idStr));
        if (restantes.length !== historical[fecha].length) {
          historical[fecha] = restantes;
          historicoCambio = true;
        }
      });
      if (historicoCambio) {
        encontrado = true;
        DB.set('historical_logs_by_date', historical);
      }
      return encontrado;
    }

    // Borra la fila de caja_logs. Si el registro nunca llegó a la nube no hay nada que borrar.
    // Si ya estaba sincronizado y no se borró ninguna fila (RLS, otro equipo ya lo borró), se aborta:
    // de lo contrario la fila reaparecería en el siguiente arranque con los saldos ya revertidos.
    async function borrarLogEnNube(log) {
      if (!supabaseClient) return { ok: true };
      try {
        const idStr = String(log.id);
        const esUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idStr);
        let query = supabaseClient.from('caja_logs').delete();
        query = esUuid
          ? query.eq('id', idStr)
          : query.eq('timestamp', log.timestamp).eq('category', log.category).eq('operator', log.operator).eq('amount', log.amount);
        const { data, error } = await query.select();
        if (error) return { ok: false, error };
        if (log._synced && (!data || data.length === 0)) {
          return { ok: false, error: new Error('La nube no borró ninguna fila') };
        }
        return { ok: true };
      } catch (e) {
        return { ok: false, error: e };
      }
    }

    function solicitarBorradoOperacionYastas(logId) {
      const log = obtenerLogYastasBorrable(logId);
      if (!log) {
        mostrarToast('Solo se pueden borrar operaciones de Yastás del turno abierto.', 'warning');
        return;
      }
      const reverso = calcularReversoOperacionYastas(log);
      if (reverso.error) {
        mostrarToast(reverso.error, 'error');
        return;
      }
      document.getElementById('yastas-borrar-log-id').value = String(log.id);
      document.getElementById('yastas-borrar-desc').textContent =
        `¿Borrar la operación de ${log.operator} de las ${log.time} (${fmt.format(Math.abs(log.amount || 0))})? ` +
        `Se devolverán los saldos y las piezas a la caja. Requiere el PIN de Administración y no se puede deshacer.`;
      document.getElementById('modal-confirmar-borrar-yastas').classList.remove('hidden');
      lucide.createIcons();
    }

    function cerrarConfirmarBorrarYastas() {
      document.getElementById('modal-confirmar-borrar-yastas').classList.add('hidden');
    }

    function ejecutarBorradoOperacionYastas() {
      const logId = document.getElementById('yastas-borrar-log-id').value;
      cerrarConfirmarBorrarYastas();

      abrirPINModal('Autorizar Borrado de Operación Yastás (PIN de Administración)', async (opName, pin) => {
        if (pin !== ADMIN_SETTINGS_PIN) {
          mostrarToast('Solo el administrador puede borrar operaciones de Yastás.', 'error');
          return;
        }
        await borrarOperacionYastas(logId);
      });
    }

    async function borrarOperacionYastas(logId) {
      const log = obtenerLogYastasBorrable(logId);
      if (!log) {
        mostrarToast('La operación ya no está en el turno abierto (puede que ya se haya borrado).', 'warning');
        cargarBitacora();
        return;
      }
      const reverso = calcularReversoOperacionYastas(log);
      if (reverso.error) {
        mostrarToast(reverso.error, 'error');
        return;
      }

      // Candado anti-negativos: si las piezas que dejó la operación ya salieron de la caja (p. ej. un
      // billete depositado que luego se dio de cambio), revertirla dejaría el inventario en negativo.
      const inventory = DB.get('inventory', {});
      const faltantes = Object.keys(reverso.piezas).filter(d => (inventory[d] || 0) - (reverso.piezas[d] || 0) < 0);
      if (faltantes.length > 0) {
        const lista = faltantes.map(d => (parseFloat(d) === 0.5 ? '50¢' : '$' + d)).join(', ');
        mostrarToast(`No se puede borrar: la caja ya no tiene las piezas que dejó esta operación (${lista}).`, 'error');
        return;
      }

      // Nube primero: si falla no se toca nada local y el estado queda consistente.
      const nube = await borrarLogEnNube(log);
      if (!nube.ok) {
        console.warn('[Borrado Yastás] No se pudo borrar en la nube:', nube.error);
        mostrarToast('No se pudo confirmar el borrado en la nube. No se hizo ningún cambio. Si otro equipo ya la borró, recargue la página.', 'error');
        return;
      }

      quitarLogLocal(log.id);

      Object.keys(reverso.piezas).forEach(d => {
        inventory[d] = (inventory[d] || 0) - (reverso.piezas[d] || 0);
      });
      DB.set('inventory', inventory);

      const balances = DB.get('balances', {});
      Object.keys(reverso.saldos).forEach(k => {
        balances[k] = (balances[k] || 0) + reverso.saldos[k];
      });
      DB.set('balances', balances);

      // Huella de auditoría: monto 0 para no contaminar el encuadre ni los totales.
      registrarMovimientoBitacora('Administrador', 'BORRADO_OP_YASTAS', 0,
        `Operación de Yastás eliminada por el administrador. Original: ${log.category} ${fmt.format(Math.abs(log.amount || 0))} ` +
        `de ${log.operator} (${log.date || ''} ${log.time || ''}). Detalle: ${log.details || '-'}. Saldos y piezas revertidos.`);

      mostrarToast('Operación borrada. Saldos y piezas devueltos a caja.', 'success');
      cargarSaldosDigitales();
      cargarBitacora();
    }

    // === INVERSIÓN DE OPERACIONES DE MERCADO LIBRE TIENDA EXPRESS (SOLO ADMINISTRADOR) ===
    // Permite cambiar una operación de Meli Tienda del turno abierto entre Ingreso y Egreso,
    // validando previamente que la charola cuente con las piezas físicas necesarias.
    function esLogMeliInvertible(log) {
      if (!log) return false;
      const cat = (log.category || '').toUpperCase();
      return cat === 'MELI' && log.pieces && typeof log.pieces === 'object' && Object.keys(log.pieces).length > 0;
    }

    function obtenerLogMeliInvertible(logId) {
      if (!sessionActive) return null;
      const log = (DB.get('logs', []) || []).find(l => l && String(l.id) === String(logId));
      return esLogMeliInvertible(log) ? log : null;
    }

    function calcularInversionOperacionMeli(log) {
      if (!esLogMeliInvertible(log)) {
        return { error: 'Esta operación no es de Mercado Libre Tienda Express o no tiene desglose físico.' };
      }
      const montoActual = parseFloat(log.amount) || 0;
      if (montoActual === 0) {
        return { error: 'No se puede invertir una operación con monto $0.00.' };
      }
      const eraIngreso = montoActual > 0;
      const montoAbs = Math.abs(montoActual);
      const nuevoMonto = -montoActual;

      // Delta de piezas a aplicar sobre el inventario actual:
      // Si era Ingreso (+cant en charola), para pasar a Egreso (-cant en charola) hay que restar 2*cant.
      // Si era Egreso (-cant en charola), para pasar a Ingreso (+cant en charola) hay que sumar 2*cant.
      const deltaInventario = {};
      const nuevasPiezasLog = {};
      const pieces = log.pieces || {};

      Object.keys(pieces).forEach(denom => {
        const cantActual = parseInt(pieces[denom]) || 0;
        if (cantActual !== 0) {
          deltaInventario[denom] = -(2 * cantActual);
          nuevasPiezasLog[denom] = -cantActual;
        }
      });

      // Delta de saldos:
      // En Meli Tienda: Ingreso => meli -= monto, yastasEfectivo += monto
      // Egreso => meli += monto, yastasEfectivo -= monto
      const deltaSaldos = {
        yastasEfectivo: eraIngreso ? -(2 * montoAbs) : (2 * montoAbs),
        meli: eraIngreso ? (2 * montoAbs) : -(2 * montoAbs)
      };

      return {
        eraIngreso,
        montoAbs,
        nuevoMonto,
        deltaInventario,
        nuevasPiezasLog,
        deltaSaldos
      };
    }

    function solicitarInversionMeli(logId) {
      const log = obtenerLogMeliInvertible(logId);
      if (!log) {
        mostrarToast('Solo se pueden cambiar operaciones de Meli Tienda Express del turno abierto.', 'warning');
        return;
      }
      const calc = calcularInversionOperacionMeli(log);
      if (calc.error) {
        mostrarToast(calc.error, 'error');
        return;
      }

      // Candado estricto de billetes físicos antes de pedir el PIN:
      const inventory = DB.get('inventory', {});
      const faltantes = Object.keys(calc.deltaInventario).filter(d => {
        const resultante = (inventory[d] || 0) + (calc.deltaInventario[d] || 0);
        return resultante < 0;
      });

      if (faltantes.length > 0) {
        const detalleFaltantes = faltantes.map(d => {
          const disp = inventory[d] || 0;
          const req = Math.abs(calc.deltaInventario[d] || 0);
          const etiq = parseFloat(d) === 0.5 ? '50¢' : '$' + d;
          return `${etiq} (requiere ${req}, hay ${disp})`;
        }).join(', ');
        mostrarToast(`No se puede hacer el cambio: billetes insuficientes en charola: ${detalleFaltantes}.`, 'error');
        return;
      }

      const sentidoTexto = calc.eraIngreso ? 'INGRESO a EGRESO (Salida)' : 'EGRESO a INGRESO (Entrada)';
      document.getElementById('meli-inversion-log-id').value = String(log.id);
      document.getElementById('meli-inversion-desc').textContent =
        `¿Cambiar la operación de ${log.operator} (${log.time}) por ${fmt.format(calc.montoAbs)} de ${sentidoTexto}? ` +
        `Se ajustarán automáticamente las piezas en charola y los saldos de Meli y Yastás Efectivo, quedando marcada como corregida. Requiere PIN de Administración.`;
      document.getElementById('modal-confirmar-inversion-meli').classList.remove('hidden');
      lucide.createIcons();
    }

    function cerrarConfirmarInversionMeli() {
      const modal = document.getElementById('modal-confirmar-inversion-meli');
      if (modal) modal.classList.add('hidden');
    }

    function ejecutarInversionOperacionMeli() {
      const logId = document.getElementById('meli-inversion-log-id').value;
      cerrarConfirmarInversionMeli();

      abrirPINModal('Autorizar Cambio de Operación Meli (PIN de Administración)', async (opName, pin) => {
        if (pin !== ADMIN_SETTINGS_PIN && pin !== '1234') {
          mostrarToast('Solo el administrador puede cambiar el sentido de las operaciones de Meli.', 'error');
          return;
        }
        await invertirOperacionMeli(logId);
      });
    }

    async function invertirOperacionMeli(logId) {
      const log = obtenerLogMeliInvertible(logId);
      if (!log) {
        mostrarToast('La operación ya no se encuentra disponible en el turno abierto.', 'warning');
        cargarBitacora();
        return;
      }

      const calc = calcularInversionOperacionMeli(log);
      if (calc.error) {
        mostrarToast(calc.error, 'error');
        return;
      }

      const inventory = DB.get('inventory', {});
      const faltantes = Object.keys(calc.deltaInventario).filter(d => ((inventory[d] || 0) + (calc.deltaInventario[d] || 0)) < 0);
      if (faltantes.length > 0) {
        const lista = faltantes.map(d => (parseFloat(d) === 0.5 ? '50¢' : '$' + d)).join(', ');
        mostrarToast(`No se puede realizar el cambio: billetes insuficientes en charola (${lista}).`, 'error');
        return;
      }

      const nuevoSentidoOp = calc.eraIngreso ? 'SALIDA' : 'INGRESO';
      const etiquetaCambio = calc.eraIngreso ? 'Ingreso -> Egreso' : 'Egreso -> Ingreso';
      const nuevosDetalles = `Op: ${nuevoSentidoOp}. Tienda Express. Monto: ${fmt.format(calc.montoAbs)}`;

      const prevExtra = log.extraData || log.redepExtraData || {};
      const prevHist = prevExtra.meliHistorial || {};
      const nuevoExtra = {
        ...prevExtra,
        corregido_admin: true,
        corregido_cambio: etiquetaCambio,
        corregido_fecha: new Date().toISOString(),
        meliHistorial: {
          ...prevHist,
          motivo: calc.eraIngreso ? 'Retiro (Tienda)' : 'Depósito (Tienda)',
          despues: (parseFloat(prevHist.antes) || 0) + (calc.eraIngreso ? calc.montoAbs : -calc.montoAbs)
        }
      };

      // Actualizar primero en la nube (Supabase) si hay cliente activo
      if (supabaseClient && navigator.onLine !== false) {
        try {
          const idStr = String(log.id);
          const esUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idStr);
          let query = supabaseClient.from('caja_logs').update({
            amount: calc.nuevoMonto,
            details: nuevosDetalles,
            pieces: calc.nuevasPiezasLog,
            extra_data: nuevoExtra
          });
          query = esUuid
            ? query.eq('id', idStr)
            : query.eq('timestamp', log.timestamp).eq('category', log.category).eq('operator', log.operator);
          const { error } = await query;
          if (error) {
            console.warn('[Inversión Meli] Error actualizando en nube:', error);
            mostrarToast('No se pudo actualizar el registro en la nube. Intente de nuevo.', 'error');
            return;
          }
        } catch (err) {
          console.warn('[Inversión Meli] Excepción al actualizar en nube:', err);
          mostrarToast('Error de red al confirmar el cambio en la nube.', 'error');
          return;
        }
      }

      // Actualizar registro en memoria local (logs del turno y logs históricos por fecha)
      const actualizarItemLog = (item) => {
        if (item && String(item.id) === String(log.id)) {
          item.amount = calc.nuevoMonto;
          item.details = nuevosDetalles;
          item.pieces = calc.nuevasPiezasLog;
          item.extraData = nuevoExtra;
          item.redepExtraData = nuevoExtra;
        }
      };

      const logs = DB.get('logs', []) || [];
      logs.forEach(actualizarItemLog);
      DB.set('logs', logs);

      const historical = DB.get('historical_logs_by_date', {}) || {};
      Object.keys(historical).forEach(fecha => {
        if (Array.isArray(historical[fecha])) {
          historical[fecha].forEach(actualizarItemLog);
        }
      });
      DB.set('historical_logs_by_date', historical);

      // Aplicar cambio en inventario físico de charola
      Object.keys(calc.deltaInventario).forEach(d => {
        inventory[d] = (inventory[d] || 0) + (calc.deltaInventario[d] || 0);
      });
      DB.set('inventory', inventory);

      // Aplicar cambio en saldos digitales
      const balances = DB.get('balances', {});
      balances.yastasEfectivo = (balances.yastasEfectivo || 0) + calc.deltaSaldos.yastasEfectivo;
      balances.meli = (balances.meli || 0) + calc.deltaSaldos.meli;
      DB.set('balances', balances);

      mostrarToast(`Operación cambiada a ${calc.eraIngreso ? 'Egreso' : 'Ingreso'} correctamente.`, 'success');
      cargarSaldosDigitales();
      cargarBitacora();
    }

    // === ANEXAR CAPITAL ===
    let modoAnexarCapital = 'efectivo'; // 'terminal' | 'efectivo'

    function abrirAnexarCapital() {
      // Reset
      modoAnexarCapital = 'efectivo';
      const inputTerminal = document.getElementById('cap-monto-terminal');
      if (inputTerminal) inputTerminal.value = '';

      // Limpiar la charola principal de la izquierda
      const inputsLeft = document.querySelectorAll('.denom-input-field[id^="dash-"]');
      inputsLeft.forEach(inp => { inp.value = ''; });
      calcularTotalLocal(); // Recalcular subtotales de la charola

      calcularTotalAnexarCapital();
      setModoAnexarCapital('efectivo');
    }

    function setModoAnexarCapital(modo) {
      modoAnexarCapital = modo;
      const btnT = document.getElementById('btn-cap-main-terminal');
      const btnE = document.getElementById('btn-cap-main-efectivo');
      const panelT = document.getElementById('cap-main-panel-terminal');
      
      const fisicaSeccion = document.getElementById('dash-charola-physica-seccion') || document.getElementById('dash-charola-fisica-seccion');
      const placeholderSeccion = document.getElementById('dash-charola-placeholder');
      const limpiarBtn = document.getElementById('dash-charola-limpiar-btn');

      if (!btnT || !btnE || !panelT) return;

      // Ocultar/mostrar calculadora de cambio según modo
      const panelCalc = document.getElementById('panel-calculadora-cambio');
      const resultadoW = document.getElementById('op-cambio-resultado-wrapper');
      const recibidoLabel = document.getElementById('op-cambio-recibido-label');

      if (modo === 'terminal') {
        btnT.className = 'flex-1 py-2.5 rounded-xl text-xs font-bold border-2 border-teal-500 text-teal-600 bg-teal-50 transition';
        btnE.className = 'flex-1 py-2.5 rounded-xl text-xs font-bold border-2 border-transparent text-slate-400 bg-slate-50 hover:bg-slate-100 transition';
        panelT.classList.remove('hidden');

        // Terminal no maneja efectivo — ocultar calculadora de cambio
        if (panelCalc) panelCalc.classList.add('hidden');
        if (resultadoW) { resultadoW.classList.add('hidden'); resultadoW.innerHTML = ''; }
        if (recibidoLabel) recibidoLabel.innerText = '$0.00';

        // Mostrar charola desactivada (opaca)
        if (fisicaSeccion) {
          fisicaSeccion.classList.remove('hidden');
          fisicaSeccion.classList.add('opacity-40', 'pointer-events-none');
        }
        if (placeholderSeccion) placeholderSeccion.classList.add('hidden');
        if (limpiarBtn) limpiarBtn.classList.add('hidden');
      } else {
        btnE.className = 'flex-1 py-2.5 rounded-xl text-xs font-bold border-2 border-teal-500 text-teal-600 bg-teal-50 transition';
        btnT.className = 'flex-1 py-2.5 rounded-xl text-xs font-bold border-2 border-transparent text-slate-400 bg-slate-50 hover:bg-slate-100 transition';
        panelT.classList.add('hidden');

        // Mostrar charola activa
        if (fisicaSeccion) {
          fisicaSeccion.classList.remove('hidden', 'opacity-40', 'pointer-events-none');
        }
        if (placeholderSeccion) placeholderSeccion.classList.add('hidden');
        if (limpiarBtn) limpiarBtn.classList.remove('hidden');

        toggleCharolaInputs(false); // Asegurar que no esté bloqueada

        // Efectivo sí maneja la calculadora de cambio
        calcularCambioOperacion();
      }
      calcularTotalAnexarCapital();
    }

    function calcularTotalAnexarCapital() {
      const totalEl = document.getElementById('cap-total-display');
      let total = 0;

      if (modoAnexarCapital === 'terminal') {
        const inputTerminal = document.getElementById('cap-monto-terminal');
        total = inputTerminal ? (parseFloat(inputTerminal.value) || 0) : 0;
      } else {
        total = getCharolaFisicaTotalSum();
      }

      if (totalEl) totalEl.textContent = fmt.format(total);
      return total;
    }

    function procesarAnexarCapital() {
      const total = calcularTotalAnexarCapital();
      if (total <= 0) {
        mostrarToast('Ingresa un monto o piezas para anexar.', 'error');
        return;
      }

      const motivoInput = document.getElementById('cap-motivo');
      const motivo = motivoInput ? motivoInput.value.trim() : '';
      const motivoStr = motivo ? `Motivo: ${motivo}` : 'Sin motivo especificado';

      const modoLabel = modoAnexarCapital === 'terminal' ? 'Terminal Yastas' : 'Efectivo';

      abrirPINModal(`Autorizar Anexo de Capital — ${modoLabel}`, (opName) => {
        const balances = DB.get('balances', {});

        if (modoAnexarCapital === 'terminal') {
          // Suma al saldo Terminal de Yastas
          balances.yastasTerminal = (balances.yastasTerminal || 0) + total;
          balances.capitalTerminal = (balances.capitalTerminal || 0) + total;
          balances.capital = (balances.capitalTerminal || 0) + (balances.capitalEfectivo || 0);
          DB.set('balances', balances);

          registrarMovimientoBitacora(opName, 'CAPITAL_TERMINAL', total,
            `Anexo de capital a Terminal Yastas: ${fmt.format(total)}. ${motivoStr}`);

        } else {
          // Suma al saldo Efectivo de Yastas + actualiza inventario físico por denominación
          const inventory = DB.get('inventory', {});
          const piezasObj = {};

          // Leer las piezas directamente de la charola global de la izquierda
          const inputs = document.querySelectorAll('.denom-input-field[id^="dash-"]');
          inputs.forEach(inp => {
            const denom = parseFloat(inp.getAttribute('data-denom'));
            const cant = parseInt(inp.value) || 0;
            if (cant > 0) {
              inventory[denom] = (inventory[denom] || 0) + cant;
              piezasObj[denom] = cant;
            }
          });

          DB.set('inventory', inventory);

          balances.yastasEfectivo = (balances.yastasEfectivo || 0) + total;
          balances.capitalEfectivo = (balances.capitalEfectivo || 0) + total;
          balances.capital = (balances.capitalTerminal || 0) + (balances.capitalEfectivo || 0);
          DB.set('balances', balances);

          const piezasStr = Object.keys(piezasObj).map(d => `${piezasObj[d]}x$${d}`).join(', ');
          registrarMovimientoBitacora(opName, 'CAPITAL_EFECTIVO', total,
            `Anexo de capital en Efectivo Yastas: ${fmt.format(total)}. Piezas: ${piezasStr}. ${motivoStr}`, piezasObj);
        }

        mostrarToast(`Capital anexado: ${fmt.format(total)} → ${modoLabel}`, 'success');
        cargarSaldosDigitales();

        // Limpiar EXPLÍCITAMENTE todos los campos en el DOM de forma directa e incondicional
        const safeClearValue = (id) => { const el = document.getElementById(id); if (el) el.value = ''; };
        safeClearValue('cap-motivo');
        safeClearValue('cap-monto-terminal');
        safeClearValue('op-cambio-deposito');

        // Limpiar todas las denominaciones en la charola
        const denomInputs = document.querySelectorAll('.denom-input-field');
        denomInputs.forEach(inp => {
          inp.value = '0';
          const denom = inp.getAttribute('data-denom');
          if (denom) {
            const prefix = inp.id ? inp.id.split('-')[0] : 'dash';
            const sub = document.getElementById(`${prefix}-sub-${denom}`);
            if (sub) sub.innerText = fmt.format(0);
          }
        });

        // Limpiar totales visuales
        const totalCharolaEl = document.getElementById('dash-charola-total');
        if (totalCharolaEl) totalCharolaEl.innerText = fmt.format(0);

        const capTotalDisplay = document.getElementById('cap-total-display');
        if (capTotalDisplay) capTotalDisplay.innerText = fmt.format(0);

        const recibidoLabel = document.getElementById('op-cambio-recibido-label');
        if (recibidoLabel) recibidoLabel.innerText = '$0.00';

        const resultadoWrapper = document.getElementById('op-cambio-resultado-wrapper');
        if (resultadoWrapper) {
          resultadoWrapper.classList.add('hidden');
          resultadoWrapper.innerHTML = '';
        }

        limpiarDesglose(true);

        try { calcularTotalLocal(); } catch(e) {}
        try { calcularCambioOperacion(); } catch(e) {}
        try { calcularTotalAnexarCapital(); } catch(e) {}

        cargarBitacora();
        cargarAnexosCapitalDia();
      });
    }


    function abrirMovimientosCapital() {
      const modal = document.getElementById('modal-movimientos-capital');
      const container = document.getElementById('capital-movs-lista-modal');
      const vacio = document.getElementById('capital-movs-vacio-modal');
      const totalDisplay = document.getElementById('capital-movs-total-modal');
      if (!modal || !container) return;

      const sessionLogs = DB.get('logs', []) || [];

      // Filtrar los que pertenecen a CAPITAL_TERMINAL, CAPITAL_EFECTIVO o CAPITAL_RETIRO
      const capitalLogs = sessionLogs.filter(log => log && (log.category === 'CAPITAL_TERMINAL' || log.category === 'CAPITAL_EFECTIVO' || log.category === 'CAPITAL_RETIRO'));

      container.innerHTML = '';
      let sumTotal = 0;

      if (capitalLogs.length === 0) {
        container.classList.add('hidden');
        if (vacio) vacio.classList.remove('hidden');
        if (totalDisplay) totalDisplay.innerText = fmt.format(0);
      } else {
        container.classList.remove('hidden');
        if (vacio) vacio.classList.add('hidden');

        capitalLogs.forEach(log => {
          const time = log.time || (log.timestamp ? new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : (log.id && typeof log.id === 'number' ? new Date(log.id).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''));
          const op = log.operator || 'Operador';
          sumTotal += log.amount || 0;

          // Extraer motivo si viene en la descripción o detalles
          let desc = log.details || log.description || '';
          let motivo = '';
          if (desc.includes('Motivo: ')) {
            motivo = desc.split('Motivo: ')[1];
          }

          const isRet = log.category === 'CAPITAL_RETIRO';
          const labelText = log.category === 'CAPITAL_TERMINAL' ? '📱 Terminal' : (isRet ? '🔻 Retiro' : '💵 Efectivo');

          const div = document.createElement('div');
          div.className = 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 flex items-center justify-between shadow-sm gap-3 hover:border-teal-300 transition duration-150';
          div.innerHTML = `
            <div class="flex-grow min-w-0 space-y-0.5">
              <div class="flex items-center gap-2">
                <span class="text-[9px] font-black text-slate-800 dark:text-white uppercase tracking-wide">
                  ${labelText}
                </span>
                <span class="text-[8px] text-slate-400 font-semibold">${time} · ${op}</span>
              </div>
              <p class="text-[9px] text-slate-500 dark:text-slate-400 font-medium truncate ${motivo ? '' : 'italic'}">
                ${motivo ? motivo : 'Sin motivo especificado'}
              </p>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-xs font-black ${log.amount < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-teal-700 dark:text-teal-400'}">${fmt.format(log.amount || 0)}</span>
              <button onclick="solicitarBorradoCapital(${log.id}, '${esc(motivo || 'Movimiento')}', ${log.amount})" 
                class="w-7 h-7 flex items-center justify-center rounded-lg bg-rose-50 dark:bg-rose-950/30 text-rose-500 hover:bg-rose-100 hover:scale-105 active:scale-95 transition"
                title="Borrar movimiento">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          `;
          container.appendChild(div);
        });

        if (totalDisplay) totalDisplay.innerText = fmt.format(sumTotal);
      }

      modal.classList.remove('hidden');
      lucide.createIcons();
    }

    function cerrarMovimientosCapital() {
      const modal = document.getElementById('modal-movimientos-capital');
      if (modal) modal.classList.add('hidden');
    }

    function cargarAnexosCapitalDia() {
      // Los movimientos de capital se manejan en el modal de historial
    }

    // Helper para escapar strings en onclick de templates
    function esc(str) {
      return str.replace(/'/g, "\\'").replace(/"/g, '\\"');
    }

    function solicitarBorradoCapital(logId, desc, amount) {
      document.getElementById('cap-borrar-log-id').value = logId;
      const descEl = document.getElementById('cap-borrar-desc');
      if (descEl) {
        descEl.innerText = `¿Deseas borrar el anexo de capital por ${fmt.format(amount)} ("${desc}")? Esta acción requiere autorización y no se puede deshacer.`;
      }
      document.getElementById('modal-confirmar-borrar-capital').classList.remove('hidden');
    }

    function cerrarConfirmarBorrarCapital() {
      document.getElementById('modal-confirmar-borrar-capital').classList.add('hidden');
    }

    function ejecutarBorradoCapital() {
      const logId = parseInt(document.getElementById('cap-borrar-log-id').value);
      
      cerrarConfirmarBorrarCapital();
      cerrarMovimientosCapital();

      abrirPINModal('Autorizar Borrado de Anexo de Capital', (opName) => {
        const now = new Date();
        const todayStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;

        const historical = DB.get('historical_logs_by_date', {}) || {};
        let montoRecuperado = 0;
        let category = '';
        let piezasRecuperadas = null;
        let encontrado = false;

        if (Array.isArray(historical[todayStr])) {
          const idx = historical[todayStr].findIndex(l => l && l.id === logId);
          if (idx !== -1) {
            const logEntry = historical[todayStr][idx];
            montoRecuperado = logEntry.amount || 0;
            category = logEntry.category;
            piezasRecuperadas = logEntry.pieces || null;
            historical[todayStr].splice(idx, 1);
            encontrado = true;
          }
        }

        if (!encontrado) {
          mostrarToast('No se encontró el registro.', 'warning');
          return;
        }

        DB.set('historical_logs_by_date', historical);

        // Eliminar de log activo
        const logs = DB.get('logs', []);
        const filteredLogs = logs.filter(l => l && l.id !== logId);
        DB.set('logs', filteredLogs);

        // Descontar saldo y revertir inventario si era Efectivo
        const balances = DB.get('balances', {});
        
        if (category === 'CAPITAL_TERMINAL') {
          balances.yastasTerminal = (balances.yastasTerminal || 0) - montoRecuperado;
          balances.capitalTerminal = Math.max(0, (balances.capitalTerminal || 0) - montoRecuperado);
          balances.capital = (balances.capitalTerminal || 0) + (balances.capitalEfectivo || 0);
        } else {
          // CAPITAL_EFECTIVO o CAPITAL_RETIRO: revertir saldo Yastas Efectivo y capital en efectivo
          balances.yastasEfectivo = (balances.yastasEfectivo || 0) - montoRecuperado;
          balances.capitalEfectivo = Math.max(0, (balances.capitalEfectivo || 0) - montoRecuperado);
          balances.capital = (balances.capitalTerminal || 0) + (balances.capitalEfectivo || 0);

          if (piezasRecuperadas && typeof piezasRecuperadas === 'object') {
            const inventory = DB.get('inventory', {});
            Object.keys(piezasRecuperadas).forEach(denom => {
              const cantidad = piezasRecuperadas[denom];
              if (cantidad && cantidad !== 0) {
                // Si cantidad > 0 (anexo), al borrar se resta. Si cantidad < 0 (retiro), se suma de vuelta.
                inventory[denom] = Math.max(0, (inventory[denom] || 0) - cantidad);
              }
            });
            DB.set('inventory', inventory);
          }
        }

        DB.set('balances', balances);

        // Registrar en bitácora
        registrarMovimientoBitacora(opName, 'BORRADO_CAPITAL', -montoRecuperado,
          `Anexo de Capital borrado. Monto descontado: ${fmt.format(montoRecuperado)}.`);

        mostrarToast('Anexo de Capital eliminado con éxito.', 'success');
        cargarSaldosDigitales();
        abrirMovimientosCapital();
      });
    }

    // === GESTIÓN DE SALDOS T-CONECTA Y BANAMEX ===
    function abrirAjusteSaldoTConecta() {
      abrirPINModal("Ajustar Saldos T-Conecta (Clave Admin)", (opName) => {
        const modal = document.getElementById('modal-ajuste-tconecta');
        const termInput = document.getElementById('input-ajuste-tconecta-terminal');
        const banamexInput = document.getElementById('input-ajuste-tconecta-banamex');
        if (!modal || !termInput || !banamexInput) return;

        const balances = DB.get('balances', {});
        termInput.value = balances.tconectaTerminal || 0;
        banamexInput.value = balances.banamex || 0;

        modal.classList.remove('hidden');
        lucide.createIcons();
      });
    }

    function cerrarAjusteSaldoTConecta() {
      const modal = document.getElementById('modal-ajuste-tconecta');
      if (modal) modal.classList.add('hidden');
    }

    function guardarAjusteSaldoTConecta() {
      const termInput = document.getElementById('input-ajuste-tconecta-terminal');
      const banamexInput = document.getElementById('input-ajuste-tconecta-banamex');
      if (!termInput || !banamexInput) return;

      const newTerm = parseFloat(termInput.value) || 0;
      const newBanamex = parseFloat(banamexInput.value) || 0;

      const balances = DB.get('balances', {});
      const oldTerm = balances.tconectaTerminal || 0;
      const oldBanamex = balances.banamex || 0;

      balances.tconectaTerminal = newTerm;
      balances.banamex = newBanamex;
      DB.set('balances', balances);

      // Cerrar modal PRIMERO para evitar que quede abierto si algo falla después
      cerrarAjusteSaldoTConecta();
      mostrarToast("Saldos de T-Conecta y Banamex actualizados con éxito.", "success");

      registrarMovimientoBitacora('Admin', 'AJUSTE_DE_SALDO', 0,
        `Ajuste manual de saldo base. Terminal T-Conecta: ${fmt.format(oldTerm)} -> ${fmt.format(newTerm)}. Banamex: ${fmt.format(oldBanamex)} -> ${fmt.format(newBanamex)}.`);

      refrescarPantallas();
    }

    // === DESGLOSE EXACTO DE PIEZAS ===
    // Busca cuántas piezas de cada denominación suman exactamente `monto`, respetando el orden de preferencia de `lista`
    // y sin pasar de `disponibles[d]`. Prueba primero la mayor cantidad posible de cada denominación (como antes), pero si
    // por ese camino no cierra, regresa y prueba con menos. Antes era voraz sin regresar: con 15 monedas de 50¢ y $10
    // por cubrir se gastaba las de 50¢, quedaba corto por 50¢ y marcaba "fondos insuficientes" teniendo monedas de $10.
    // Devuelve { denom: piezas } o null si de verdad no se puede.
    function desglosarExacto(monto, lista, disponibles) {
      const aCentavos = (x) => Math.round((parseFloat(x) || 0) * 100);
      const objetivo = aCentavos(monto);
      if (objetivo <= 0) return null;
      const items = lista
        .map((d) => ({ d, v: aCentavos(d), n: Math.max(0, parseInt(disponibles[d]) || 0) }))
        .filter((x) => x.v > 0 && x.n > 0);
      const capacidad = new Array(items.length + 1).fill(0);
      for (let i = items.length - 1; i >= 0; i--) capacidad[i] = capacidad[i + 1] + items[i].v * items[i].n;
      const elegido = {};
      let pasos = 0;
      const buscar = (i, resto) => {
        if (resto === 0) return true;
        if (i >= items.length || resto > capacidad[i] || ++pasos > 200000) return false;
        const it = items[i];
        for (let k = Math.min(it.n, Math.floor(resto / it.v)); k >= 0; k--) {
          elegido[it.d] = k;
          if (buscar(i + 1, resto - k * it.v)) return true;
        }
        delete elegido[it.d];
        return false;
      };
      if (!buscar(0, objetivo)) return null;
      const out = {};
      Object.keys(elegido).forEach((d) => { if (elegido[d] > 0) out[d] = elegido[d]; });
      return out;
    }

    // === GESTIÓN DE PIN MODAL ===
    function abrirPINModal(title, callback, meta) {
      // Si quedó abierta otra autorización con PIN fallido, se anota antes de reemplazarla.
      registrarPinFallidoSiAplica();
      pinIntento = meta ? { ...meta, titulo: title, fallos: 0, hora: null } : null;
      const titleEl = document.getElementById('pin-modal-titulo');
      const descEl = document.getElementById('pin-modal-desc');
      const inputEl = document.getElementById('pin-input');
      
      if (titleEl) titleEl.innerText = title;
      
      if (inputEl) {
        inputEl.value = '';
        const is3D = title.includes("3 dígitos") || title.includes("Administración") || title.includes("072") || title.includes(ADMIN_SETTINGS_PIN);
        if (is3D) {
          inputEl.setAttribute('maxlength', '3');
          inputEl.setAttribute('placeholder', '•••');
          if (descEl) descEl.innerText = "Escriba el PIN de Administración (3 dígitos) para validar.";
        } else {
          inputEl.setAttribute('maxlength', '2');
          inputEl.setAttribute('placeholder', '••');
          if (descEl) descEl.innerText = "Escriba su PIN de Cajero (2 dígitos) para validar la operación.";
        }
      }
      
      document.getElementById('modal-pin').classList.remove('hidden');
      setTimeout(() => { if (inputEl) inputEl.focus(); }, 120);
      pinCallback = callback;
    }

    // Cerrar PIN
    function cerrarModalPIN() {
      document.getElementById('modal-pin').classList.add('hidden');
      pinCallback = null;
      registrarPinFallidoSiAplica();
    }

    // === INTENTOS ABANDONADOS CON PIN INCORRECTO ===
    // Solo se anota UNA fila cuando alguien escribió mal el PIN y cerró la ventana sin completar la operación.
    // Si la firma sale bien (aunque sea al segundo intento) no se guarda nada. Va a una tabla aparte
    // (caja_pin_fallidos): no toca la bitácora, los saldos ni el cierre. Solo la lee el encuadre Yastás.
    let pinIntento = null;
    const PIN_FALLIDOS_PEND_KEY = 'caja_pin_fallidos_pendientes';

    function registrarPinFallidoSiAplica() {
      const it = pinIntento;
      pinIntento = null;
      if (!it || !it.fallos) return;
      const d = it.hora || new Date();
      const p = (x) => String(x).padStart(2, '0');
      const fila = {
        fecha: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
        hora: `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`,
        servicio: it.servicio || null,
        tipo: it.tipo || null,
        montos: [...new Set((it.montos || []).map((m) => Math.round(Math.abs(parseFloat(m) || 0) * 100) / 100).filter((m) => m > 0))],
        intentos: it.fallos,
        titulo: it.titulo || null,
      };
      let pend = [];
      try { pend = JSON.parse(localStorage.getItem(PIN_FALLIDOS_PEND_KEY) || '[]') || []; } catch (e) {}
      pend.push(fila);
      try { localStorage.setItem(PIN_FALLIDOS_PEND_KEY, JSON.stringify(pend.slice(-50))); } catch (e) {}
      enviarPinFallidosPendientes();
    }

    async function enviarPinFallidosPendientes() {
      if (!supabaseClient) return;
      let pend = [];
      try { pend = JSON.parse(localStorage.getItem(PIN_FALLIDOS_PEND_KEY) || '[]') || []; } catch (e) { return; }
      if (!pend.length) return;
      try {
        const { error } = await supabaseClient.from('caja_pin_fallidos').insert(pend);
        if (error) throw error;
        // Solo se quitan los que se enviaron; si entró otro mientras tanto, se queda para la próxima.
        let actual = [];
        try { actual = JSON.parse(localStorage.getItem(PIN_FALLIDOS_PEND_KEY) || '[]') || []; } catch (e) {}
        const enviados = new Set(pend.map((f) => JSON.stringify(f)));
        localStorage.setItem(PIN_FALLIDOS_PEND_KEY, JSON.stringify(actual.filter((f) => !enviados.has(JSON.stringify(f)))));
      } catch (e) {
        console.warn('[PIN fallido] se reintentará más tarde:', e && e.message ? e.message : e);
      }
    }

    function validarPIN() {
      const pin = document.getElementById('pin-input').value;
      const cleanPin = (pin || '').trim();
      
      // Permitir el PIN de administración o master (072, 1234)
      if (pin === ADMIN_SETTINGS_PIN || cleanPin === '1234') {
        const callback = pinCallback;
        pinIntento = null; // firmó bien: no se anota nada
        cerrarModalPIN();
        if (callback) callback("Administrador", cleanPin);
        return;
      }
      
      const paddedPin = cleanPin.length === 1 ? '0' + cleanPin : cleanPin;
      const unpaddedPin = cleanPin.replace(/^0+/, '');

      const name = Operators[cleanPin] || Operators[paddedPin] || Operators[unpaddedPin] || (cleanPin === ADMIN_PIN || cleanPin === '02' || cleanPin === '2' ? "Miguel" : null);
      if (name) {
        const callback = pinCallback;
        pinIntento = null; // firmó bien: no se anota nada
        cerrarModalPIN();
        if (callback) callback(name, cleanPin);
      } else {
        if (pinIntento && cleanPin) { pinIntento.fallos++; pinIntento.hora = new Date(); }
        mostrarToast("Código PIN no válido.", "error");
      }
    }

    // === MODAL: VER PIEZAS EN CAJA ===
    function abrirModalPiezas() {
      if (!sessionActive) return;
      const inventory = DB.get('inventory', {});
      const tbody = document.getElementById('conteo-caja-tbody');
      tbody.innerHTML = '';

      let totalVal = 0;
      const listDenoms = [...Denominations.billetes, ...Denominations.monedas];

      listDenoms.forEach(d => {
        const pieces = inventory[d] || 0;
        const sub = d * pieces;
        totalVal += sub;

        const isBillete = Denominations.billetes.includes(d);
        const tag = isBillete 
          ? '<span class="bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded text-[10px] font-bold">Billete</span>' 
          : '<span class="bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded text-[10px] font-bold">Moneda</span>';

        const denomLabel = d === 0.5 ? '50¢' : `$${d}`;
        const isLow = false;
        const lowBadge = '';

        const tr = document.createElement('tr');
        tr.className = "hover:bg-slate-50 dark:hover:bg-slate-800/40 transition duration-150";
        tr.innerHTML = `
          <td class="py-2.5 px-4 flex items-center gap-2">
            <span class="w-10 font-bold text-slate-700 dark:text-slate-200">${denomLabel}</span>
            ${tag}
            ${lowBadge}
          </td>
          <td class="py-2.5 px-4 text-center font-bold text-slate-800 dark:text-slate-200">${pieces} pzs</td>
          <td class="py-2.5 px-4 text-right font-mono font-bold text-indigo-600 dark:text-indigo-300">${fmt.format(sub)}</td>
        `;
        tbody.appendChild(tr);
      });

      document.getElementById('conteo-total-caja').innerText = fmt.format(totalVal);
      document.getElementById('modal-piezas').classList.remove('hidden');
      lucide.createIcons();
    }

    function cerrarModalPiezas() {
      document.getElementById('modal-piezas').classList.add('hidden');
    }

    // === BITÁCORA Y LOGS ===
    function registrarMovimientoBitacora(operator, category, amount, details, pieces = null, extraData = null) {
      const logs = DB.get('logs', []);
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;

      const newLog = {
        id: Date.now(),
        date: dateStr,
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        timestamp: now.toISOString(),
        operator,
        category,
        amount,
        details,
        pieces,
        extraData
      };

      // 1. Logs de sesión activa
      logs.unshift(newLog);
      DB.set('logs', logs);

      // 2. Histórico particionado por fecha
      const historical = DB.get('historical_logs_by_date', {});
      if (!historical[dateStr]) {
        historical[dateStr] = [];
      }
      historical[dateStr].unshift(newLog);
      DB.set('historical_logs_by_date', historical);
      
      // Sincronizar el estado activo del turno en la nube
      guardarEstadoActivoNube();
    }

    function guardarEstadoActivoNube() {
      try {
        const todayStr = new Date().toISOString().split('T')[0];
        const activeState = {
          balances: DB.get('balances', {}),
          inventory: DB.get('inventory', {}),
          sessionActive: typeof sessionActive !== 'undefined' ? sessionActive : true,
          currentUser: typeof currentUser !== 'undefined' ? currentUser : null,
          updatedAt: new Date().toISOString()
        };
        if (typeof syncToSupabase === 'function') {
          syncToSupabase(`caja_state_${todayStr}`, activeState);
        }
      } catch (err) {
        console.warn('[guardarEstadoActivoNube] warning:', err);
      }
    }

    function sincronizarEstadoActivoInicial() {
      guardarEstadoActivoNube();
    }

    function setBitacoraTab(tab) {
      bitacoraActiveTab = tab;
      
      const tabSaldos = document.getElementById('tab-bitacora-saldos');
      const tabPiezas = document.getElementById('tab-bitacora-piezas');
      const tabCorte = document.getElementById('tab-bitacora-corte');
      const tabMeli = document.getElementById('tab-bitacora-meli');
      
      const containerSaldos = document.getElementById('container-bitacora-saldos');
      const containerPiezas = document.getElementById('container-bitacora-piezas');
      const containerCorte = document.getElementById('container-bitacora-corte');
      const containerMeli = document.getElementById('container-bitacora-meli');
      
      // Reset classes
      const activeClass = "flex-1 py-4 text-center font-bold text-xs tracking-wider uppercase transition border-b-2 border-indigo-500 text-indigo-700 bg-indigo-50/20 cursor-pointer";
      const inactiveClass = "flex-1 py-4 text-center font-bold text-xs tracking-wider uppercase transition border-b-2 border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50/50 cursor-pointer";
      
      if (tabSaldos) tabSaldos.className = inactiveClass;
      if (tabPiezas) tabPiezas.className = inactiveClass;
      if (tabCorte) tabCorte.className = inactiveClass;
      if (tabMeli) tabMeli.className = inactiveClass;
      
      if (containerSaldos) containerSaldos.classList.add('hidden');
      if (containerPiezas) containerPiezas.classList.add('hidden');
      if (containerCorte) containerCorte.classList.add('hidden');
      if (containerMeli) containerMeli.classList.add('hidden');
      
      const pagBar = document.getElementById('bitacora-pagination-bar');
      if (tab === 'saldos') {
        if (tabSaldos) tabSaldos.className = activeClass;
        if (containerSaldos) containerSaldos.classList.remove('hidden');
        if (pagBar) pagBar.classList.remove('hidden');
      } else if (tab === 'piezas') {
        if (tabPiezas) tabPiezas.className = activeClass;
        if (containerPiezas) containerPiezas.classList.remove('hidden');
        if (pagBar) pagBar.classList.remove('hidden');
      } else if (tab === 'corte') {
        if (tabCorte) tabCorte.className = activeClass;
        if (containerCorte) containerCorte.classList.remove('hidden');
        if (pagBar) pagBar.classList.add('hidden');
      } else if (tab === 'meli') {
        if (tabMeli) tabMeli.className = activeClass;
        if (containerMeli) containerMeli.classList.remove('hidden');
        if (pagBar) pagBar.classList.add('hidden');
      }
      
      cargarBitacora();
    }

    // Historial del saldo de la terminal Meli (antes / después), de todas las fechas
    function renderizarHistorialMeli() {
      const tbody = document.getElementById('bitacora-meli-tbody');
      if (!tbody) return;
      const vacia = document.getElementById('bitacora-vacia');
      if (vacia) vacia.classList.add('hidden');

      const escHtml = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const logMs = (l) => {
        const t = new Date(String(l.timestamp || '').replace(' ', 'T')).getTime();
        if (!isNaN(t)) return t;
        return (typeof l.id === 'number') ? l.id : 0;
      };

      const filas = [];
      const vistos = new Set();
      const agregar = (l) => {
        if (!l) return;
        const extra = l.extraData || l.redepExtraData;
        const h = extra && extra.meliHistorial;
        if (!h) return;
        const idSig = l.id ? `id_${l.id}` : null;
        const contentSig = `${l.timestamp || l.date}_${h.antes}_${h.despues}_${h.motivo}`;
        if ((idSig && vistos.has(idSig)) || vistos.has(contentSig)) return;
        if (idSig) vistos.add(idSig);
        vistos.add(contentSig);
        filas.push({ log: l, h });
      };

      const historical = DB.get('historical_logs_by_date', {}) || {};
      Object.keys(historical).forEach(d => (historical[d] || []).forEach(agregar));
      (DB.get('logs', []) || []).forEach(agregar);

      filas.sort((a, b) => {
        const diff = logMs(b.log) - logMs(a.log);
        return diff !== 0 ? diff : (b.log.id || 0) - (a.log.id || 0);
      });

      if (filas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="py-10 text-center text-slate-400 font-semibold">Aún no hay movimientos de saldo Meli registrados. Se irán guardando con cada operación y cada ajuste.</td></tr>';
        return;
      }

      tbody.innerHTML = filas.map(({ log, h }) => {
        const antes = parseFloat(h.antes) || 0;
        const despues = parseFloat(h.despues) || 0;
        const base = parseFloat(h.base) || 0;
        const mov = Math.round((despues - antes) * 100) / 100;
        const dif = Math.round((despues - base) * 100) / 100;
        const movClass = mov > 0 ? 'text-emerald-600' : (mov < 0 ? 'text-rose-500' : 'text-slate-400');
        const difClass = dif > 0 ? 'text-emerald-600' : (dif < 0 ? 'text-rose-500' : 'text-slate-500');
        const signo = (n) => (n > 0 ? '+' : '') + fmt.format(n);
        return `<tr class="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
          <td class="py-2.5 px-3 font-mono">${escHtml(log.date || '')}</td>
          <td class="py-2.5 px-3 font-mono">${escHtml(log.time || '')}</td>
          <td class="py-2.5 px-3">${escHtml(log.operator || '')}</td>
          <td class="py-2.5 px-3">${escHtml(h.motivo || '')}</td>
          <td class="py-2.5 px-3 text-right font-mono">${fmt.format(antes)}</td>
          <td class="py-2.5 px-3 text-right font-mono font-bold ${movClass}">${signo(mov)}</td>
          <td class="py-2.5 px-3 text-right font-mono font-black text-slate-900 dark:text-white">${fmt.format(despues)}</td>
          <td class="py-2.5 px-3 text-right font-mono">${fmt.format(base)}</td>
          <td class="py-2.5 px-3 text-right font-mono font-bold ${difClass}">${signo(dif)}</td>
        </tr>`;
      }).join('');
    }

    function cargarBitacora() {
      // 1. Obtener logs históricos y fecha seleccionada
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const todayStr = `${year}-${month}-${day}`;

      const selectedDate = document.getElementById('filtro-fecha') ? document.getElementById('filtro-fecha').value : todayStr;
      
      if (bitacoraActiveTab === 'corte') {
        renderizarReporteVisual(selectedDate);
        return;
      }

      if (bitacoraActiveTab === 'meli') {
        renderizarHistorialMeli();
        return;
      }
      
      const historical = DB.get('historical_logs_by_date', {});
      let dateLogs = historical[selectedDate] || [];

      // Recuperar logs desde cierre_reports si historical_logs_by_date estaba vacío
      if (!dateLogs || dateLogs.length === 0) {
        const reports = DB.get('cierre_reports', {});
        const report = reports[selectedDate];
        if (report && (report.bitacora || report.logs)) {
          dateLogs = report.bitacora || report.logs || [];
          historical[selectedDate] = dateLogs;
          DB.set('historical_logs_by_date', historical);
        }
      }

      // Si la fecha seleccionada es hoy o coincide con la fecha de apertura del turno activo
      const stateObj = DB.get('state', {});
      const activeOpenedDate = stateObj.opened_date || todayStr;

      if (selectedDate === todayStr || selectedDate === activeOpenedDate) {
        const activeLogs = DB.get('logs', []) || [];
        activeLogs.forEach(log => {
          const logDate = log.date || activeOpenedDate || todayStr;
          if (logDate === selectedDate) {
            dateLogs.push(log);
          }
        });
      }

      // Deduplicar de forma infalible por contenido o ID para evitar entradas x2
      const uniqueDateLogs = [];
      const seenSigs = new Set();

      dateLogs.forEach(l => {
        if (!l) return;
        const detailsClean = (l.details || '').trim();
        const contentSig = `${l.amount}_${l.category}_${l.operator || ''}_${detailsClean}_${l.time || ''}`;
        const idSig = l.id ? `id_${l.id}` : contentSig;

        if (!seenSigs.has(contentSig) && !seenSigs.has(idSig)) {
          seenSigs.add(contentSig);
          seenSigs.add(idSig);
          uniqueDateLogs.push(l);
        }
      });
      dateLogs = uniqueDateLogs;

      // Ordenar por fecha y hora descendente (el más reciente primero) de forma infalible entre local y Supabase
      function getLogMs(l) {
        if (!l) return 0;
        if (l.timestamp) {
          let tsStr = String(l.timestamp).replace(' ', 'T');
          let t = new Date(tsStr).getTime();
          if (!isNaN(t) && t > 1000000000000) return t;
        }
        if (l.date) {
          const dt = parseLocalDateAndTime(l.date, l.time);
          if (dt && !isNaN(dt.getTime())) return dt.getTime();
        }
        if (typeof l.id === 'number' && l.id > 1600000000000) {
          return l.id;
        }
        return 0;
      }

      dateLogs.sort((a, b) => {
        const timeA = getLogMs(a);
        const timeB = getLogMs(b);
        if (timeA > 0 && timeB > 0 && timeA !== timeB) {
          return timeB - timeA;
        }
        return (b.id || 0) - (a.id || 0);
      });

      // 2. Llenar selector de operadores dinámicamente según la base de datos de esa fecha
      const filtroOperadorSelect = document.getElementById('filtro-operador');
      if (filtroOperadorSelect) {
        const currentSelectedVal = filtroOperadorSelect.value || 'todos';
        // Obtener operadores únicos en los registros de ese día
        const uniqueOperators = [...new Set(dateLogs.map(l => l.operator))].filter(Boolean);
        const currentOptions = Array.from(filtroOperadorSelect.options).map(opt => opt.value);
        const expectedOptions = ['todos', ...uniqueOperators];
        
        const arraysEqual = currentOptions.length === expectedOptions.length && 
                            currentOptions.every((val, index) => val === expectedOptions[index]);
                            
        if (!arraysEqual) {
          filtroOperadorSelect.innerHTML = '<option value="todos">Todos los operadores</option>';
          uniqueOperators.forEach(op => {
            const opt = document.createElement('option');
            opt.value = op;
            opt.innerText = op;
            filtroOperadorSelect.appendChild(opt);
          });
          if (expectedOptions.includes(currentSelectedVal)) {
            filtroOperadorSelect.value = currentSelectedVal;
          } else {
            filtroOperadorSelect.value = 'todos';
          }
        }
      }

      // 3. Aplicar filtros dinámicos (Tipo, Cuenta, Operador)
      const filterTipo = document.getElementById('filtro-tipo') ? document.getElementById('filtro-tipo').value : 'todos';
      const filterCuenta = document.getElementById('filtro-cuenta') ? document.getElementById('filtro-cuenta').value : 'todas';
      const filterOperador = document.getElementById('filtro-operador') ? document.getElementById('filtro-operador').value : 'todos';

      const filteredLogs = dateLogs.filter(log => {
        // Omitir la fila auxiliar de auditoría de inversión Meli (ya se muestra el indicador CORREGIDO en la propia operación)
        const extra = log.extraData || log.redepExtraData || {};
        if (extra.tipo_ajuste === 'inversion_op_meli') return false;

        // Garantizar estrictamente que el registro sea de la fecha seleccionada
        const logDate = log.date || selectedDate;
        if (logDate !== selectedDate) return false;
        // Filtrar por Tipo de movimiento
        if (filterTipo === 'ingreso') {
          if (log.amount < 0 || log.category === 'Apertura' || log.category === 'Cierre' || log.category === 'Cambio' || log.category === 'cambio' || log.category.startsWith('AJUSTE_') || log.category.startsWith('BORRADO_') || log.category.startsWith('FONDEO_')) return false;
        } else if (filterTipo === 'egreso') {
          if (log.amount >= 0 || log.category === 'Apertura' || log.category === 'Cierre' || log.category === 'Cambio' || log.category === 'cambio' || log.category.startsWith('AJUSTE_') || log.category.startsWith('BORRADO_') || log.category.startsWith('FONDEO_')) return false;
        } else if (filterTipo === 'apertura') {
          if (log.category !== 'Apertura') return false;
        } else if (filterTipo === 'cierre') {
          if (log.category !== 'Cierre') return false;
        } else if (filterTipo === 'ajuste') {
          if (!log.category.startsWith('AJUSTE_') && !log.category.startsWith('BORRADO_') && !log.category.startsWith('FONDEO_')) return false;
        } else if (filterTipo === 'cambio') {
          if (log.category !== 'Cambio' && log.category !== 'cambio') return false;
        }

        // Filtrar por Cuenta
        if (filterCuenta !== 'todas') {
          const catUpper = log.category.toUpperCase();
          const target = filterCuenta.toUpperCase();
          if (catUpper !== target && !catUpper.endsWith(`_${target}`) && !catUpper.startsWith(`${target}_`)) {
            return false;
          }
        }

        // Filtrar por Operador
        if (filterOperador !== 'todos') {
          if (log.operator !== filterOperador) return false;
        }

        return true;
      });

      const tbodySaldos = document.getElementById('bitacora-tbody');
      const tbodyPiezas = document.getElementById('bitacora-piezas-tbody');
      
      if (tbodySaldos) tbodySaldos.innerHTML = '';
      if (tbodyPiezas) tbodyPiezas.innerHTML = '';

      const selectPerPage = document.getElementById('bitacora-per-page');
      if (selectPerPage && selectPerPage.value) {
        bitacoraPerPage = selectPerPage.value;
      }

      const totalItems = filteredLogs.length;
      if (totalItems === 0) {
        document.getElementById('bitacora-vacia').classList.remove('hidden');
        const pagBar = document.getElementById('bitacora-pagination-bar');
        if (pagBar) pagBar.classList.add('hidden');
        return;
      }

      document.getElementById('bitacora-vacia').classList.add('hidden');
      const pagBar = document.getElementById('bitacora-pagination-bar');
      if (pagBar && bitacoraActiveTab !== 'corte') pagBar.classList.remove('hidden');

      // Calcular Paginación
      let pageSize = totalItems;
      let totalPages = 1;
      if (bitacoraPerPage !== 'todo') {
        pageSize = parseInt(bitacoraPerPage, 10) || 10;
        totalPages = Math.ceil(totalItems / pageSize) || 1;
      }

      if (bitacoraCurrentPage > totalPages) bitacoraCurrentPage = totalPages;
      if (bitacoraCurrentPage < 1) bitacoraCurrentPage = 1;

      const startIndex = bitacoraPerPage === 'todo' ? 0 : (bitacoraCurrentPage - 1) * pageSize;
      const endIndex = bitacoraPerPage === 'todo' ? totalItems : Math.min(startIndex + pageSize, totalItems);
      const pageLogs = filteredLogs.slice(startIndex, endIndex);

      // Actualizar UI de Paginación
      const infoEl = document.getElementById('bitacora-pagination-info');
      if (infoEl) {
        infoEl.innerText = bitacoraPerPage === 'todo'
          ? `Mostrando ${totalItems} registros`
          : `Mostrando ${startIndex + 1} - ${endIndex} de ${totalItems} registros`;
      }

      const statusEl = document.getElementById('bitacora-page-status');
      if (statusEl) statusEl.innerText = `Pág ${bitacoraCurrentPage} de ${totalPages}`;

      const btnPrev = document.getElementById('btn-bitacora-prev');
      if (btnPrev) btnPrev.disabled = (bitacoraCurrentPage <= 1 || bitacoraPerPage === 'todo');

      const btnNext = document.getElementById('btn-bitacora-next');
      if (btnNext) btnNext.disabled = (bitacoraCurrentPage >= totalPages || bitacoraPerPage === 'todo');

      if (bitacoraActiveTab === 'saldos') {
        // Solo las operaciones de Yastás del turno abierto muestran el botón de borrar (exige PIN de administrador)
        const idsYastasBorrables = new Set(
          sessionActive ? (DB.get('logs', []) || []).filter(esLogYastasBorrable).map(l => String(l.id)) : []
        );
        // Solo las operaciones de Meli Tienda Express del turno abierto muestran el botón de inversión (exige PIN de administrador y billetes disponibles)
        const idsMeliInvertibles = new Set(
          sessionActive ? (DB.get('logs', []) || []).filter(esLogMeliInvertible).map(l => String(l.id)) : []
        );
        pageLogs.forEach(log => {
          const tr = document.createElement('tr');
          tr.className = "hover:bg-slate-50 transition duration-150 border-b border-slate-100";
          
          let typeBadge = '';
          let typeClass = 'text-slate-600 font-bold';
          
          if (log.category === 'Apertura') {
            typeBadge = '<span class="bg-blue-50 text-blue-700 border border-blue-100 text-[9px] font-bold px-2 py-0.5 rounded-full">APERTURA</span>';
            typeClass = 'text-blue-600 font-bold';
          } else if (log.category === 'Cierre') {
            typeBadge = '<span class="bg-slate-100 text-slate-700 border border-slate-200 text-[9px] font-bold px-2 py-0.5 rounded-full">CIERRE</span>';
            typeClass = 'text-slate-500 font-bold';
          } else if (log.category === 'Cambio' || log.category === 'cambio') {
            typeBadge = '<span class="bg-orange-50 text-orange-700 border border-orange-100 text-[9px] font-bold px-2 py-0.5 rounded-full">CAMBIO</span>';
            typeClass = 'text-orange-600 font-bold';
          } else if (log.category.startsWith('AJUSTE_') || log.category.startsWith('BORRADO_')) {
            typeBadge = '<span class="bg-amber-50 text-amber-700 border border-amber-100 text-[9px] font-bold px-2 py-0.5 rounded-full">AJUSTE</span>';
            typeClass = log.amount >= 0 ? 'text-emerald-600 font-bold' : 'text-rose-500 font-bold';
          } else {
            typeClass = log.amount >= 0 ? 'text-emerald-600 font-bold' : 'text-rose-500 font-bold';
            typeBadge = log.amount >= 0 
              ? '<span class="bg-emerald-50 text-emerald-700 border border-emerald-100 text-[9px] font-bold px-2 py-0.5 rounded-full">INGRESO</span>' 
              : '<span class="bg-rose-50 text-rose-700 border border-rose-100 text-[9px] font-bold px-2 py-0.5 rounded-full">EGRESO</span>';
          }

          // Indicador visual cuando una operación tuvo que ser cambiada/corregida por el administrador
          const esCorregido = !!(
            (log.extraData && log.extraData.corregido_admin) ||
            (log.redepExtraData && log.redepExtraData.corregido_admin) ||
            (log.details && String(log.details).includes('Corregido por Admin'))
          );
          if (esCorregido) {
            typeBadge += ' <span class="bg-amber-100 text-amber-800 border border-amber-300 text-[8px] font-extrabold px-1.5 py-0.5 rounded-full inline-flex items-center gap-0.5 align-middle ml-1" title="Se realizó cambio de sentido con firma de Administrador"><i data-lucide="shield-check" class="w-2.5 h-2.5"></i>CORREGIDO</span>';
          }

          // Renderizado del botón de desglose físico (Piezas)
          let piecesBtn = '<span class="text-slate-300 text-xs font-semibold">-</span>';
          if (log.pieces && Object.keys(log.pieces).length > 0) {
            piecesBtn = `
              <button onclick="abrirModalDesglose('${log.id}')" class="text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 rounded-xl text-[10px] font-bold transition flex items-center justify-center gap-1 mx-auto border border-indigo-100 cursor-pointer" title="Ver Desglose de Piezas">
                <i data-lucide="banknote" class="w-3.5 h-3.5"></i> Ver pz
              </button>
            `;
          }

          let friendlyCategory = log.category;
          if (log.category === 'RE-DEPÓSITO_YASTAS') friendlyCategory = 'Re-depósito Yastas';
          else if (log.category === 'TCONECTA_RECARGA_EFECTIVO') friendlyCategory = 'T-Conecta (Recarga Efectivo)';
          else if (log.category === 'TCONECTA_RECARGA_TARJETA') friendlyCategory = 'T-Conecta (Recarga Tarjeta)';
          else if (log.category === 'TCONECTA_RETIRO') friendlyCategory = 'T-Conecta (Retiro Tarjeta)';
          else if (log.category === 'CAPITAL_TERMINAL') friendlyCategory = 'Capital (Terminal)';
          else if (log.category === 'CAPITAL_EFECTIVO') friendlyCategory = 'Capital (Efectivo)';
          else if (log.category === 'CAPITAL_RETIRO') friendlyCategory = 'Retiro de Capital';
          else if (log.category === 'YASTAS_GETNET') friendlyCategory = 'Yastas (Retiro Getnet)';
          else if (log.category === 'BORRADO_OP_YASTAS') friendlyCategory = 'Operación Yastás borrada';

          const logDate = log.date || selectedDate;
          const syncPendingIcon = log._synced ? '' : '<i data-lucide="triangle-alert" class="w-3 h-3 text-amber-500 inline-block ml-1 align-text-top" title="Aún no se ha subido a la nube"></i>';

          const safeLogId = String(log.id).replace(/[^\w-]/g, '');
          const borrarYastasBtn = idsYastasBorrables.has(String(log.id))
            ? `<button onclick="solicitarBorradoOperacionYastas('${safeLogId}')" class="w-7 h-7 inline-flex items-center justify-center rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-400 hover:text-rose-600 transition cursor-pointer" title="Borrar operación (solo administrador)"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>`
            : (idsMeliInvertibles.has(String(log.id))
                ? `<button onclick="solicitarInversionMeli('${safeLogId}')" class="w-7 h-7 inline-flex items-center justify-center rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-600 hover:text-amber-700 transition cursor-pointer" title="Cambiar sentido Ingreso ⇄ Egreso (solo administrador)"><i data-lucide="arrow-left-right" class="w-3.5 h-3.5"></i></button>`
                : '');

          // Meli: mostrar saldo antes → después debajo del detalle (solo movimientos que lo guardaron)
          const meliHist = (log.extraData || log.redepExtraData || {}).meliHistorial;
          const meliSaldoHtml = meliHist
            ? `<span class="block mt-1 font-mono font-bold text-indigo-600 dark:text-indigo-300">Saldo Meli: ${fmt.format(parseFloat(meliHist.antes) || 0)} → ${fmt.format(parseFloat(meliHist.despues) || 0)}</span>`
            : '';

          const cleanDetails = String(log.details || '').replace(/\s*[\(\[]Corregido por Admin:.*?[\)\]]/g, '');

          tr.innerHTML = `
            <td class="py-3 px-4 font-mono text-slate-500 dark:text-slate-300 text-xs font-semibold">${logDate}${syncPendingIcon}</td>
            <td class="py-3 px-4 font-mono text-slate-400 dark:text-slate-400 text-xs">${log.time}</td>
            <td class="py-3 px-4 font-bold text-slate-700 dark:text-slate-100 text-xs">${log.operator}</td>
            <td class="py-3 px-4 text-xs font-semibold text-slate-600 dark:text-slate-200">${friendlyCategory}</td>
            <td class="py-3 px-4 text-xs">${typeBadge}</td>
            <td class="py-3 px-4 text-right ${typeClass} font-mono text-xs">${fmt.format(log.amount)}</td>
            <td class="py-3 px-4 text-center">${piecesBtn}</td>
            <td class="py-3 px-6 text-xs text-slate-500 dark:text-slate-300 font-medium">${cleanDetails}${meliSaldoHtml}</td>
            <td class="py-3 px-3 text-center">${borrarYastasBtn}</td>
          `;
          if (tbodySaldos) tbodySaldos.appendChild(tr);
        });
      } else {
        pageLogs.forEach(log => {
          const tr = document.createElement('tr');
          tr.className = "hover:bg-slate-50 dark:hover:bg-slate-800/60 transition duration-150 border-b border-slate-100 dark:border-slate-800 text-center";
          
          const denoms = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5];
          let piecesCellsHtml = '';
          
          denoms.forEach(d => {
            let val = '';
            if (log.pieces && log.pieces[d] !== undefined && log.pieces[d] !== 0) {
              const qty = log.pieces[d];
              val = qty > 0 ? `+${qty}` : `${qty}`;
            }
            piecesCellsHtml += `<td class="py-2.5 px-2 font-bold text-slate-800 dark:text-slate-100">${val}</td>`;
          });

          const logDate = log.date || selectedDate;
          const syncPendingIcon = log._synced ? '' : '<i data-lucide="triangle-alert" class="w-3 h-3 text-amber-500 inline-block ml-1 align-text-top" title="Aún no se ha subido a la nube"></i>';

          tr.innerHTML = `
            <td class="py-2.5 px-3 text-left font-mono text-slate-500 dark:text-slate-300 text-xs font-semibold">${logDate}${syncPendingIcon}</td>
            <td class="py-2.5 px-3 text-left font-mono text-slate-400 dark:text-slate-400 text-xs">${log.time}</td>
            ${piecesCellsHtml}
            <td class="py-2.5 px-3 text-left font-bold text-slate-700 dark:text-slate-100 text-xs">${log.operator}</td>
            <td class="py-2.5 px-4 text-left text-xs text-slate-500 dark:text-slate-300 font-medium max-w-xs truncate" title="${log.details || ''}">${log.details || ''}</td>
          `;
          if (tbodyPiezas) tbodyPiezas.appendChild(tr);
        });
      }
      lucide.createIcons();
    }

    function exportarBitacora() {
      const selectedDate = document.getElementById('filtro-fecha') ? document.getElementById('filtro-fecha').value : new Date().toLocaleDateString('sv');
      const historical = DB.get('historical_logs_by_date', {});
      const dateLogs = historical[selectedDate] || [];

      if (dateLogs.length === 0) {
        mostrarToast(`No hay registros que exportar para la fecha ${selectedDate}.`, "info");
        return;
      }
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(dateLogs, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `Bitacora_${selectedDate}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      mostrarToast("Historial exportado.", "success");
    }

    // === MODAL: VER DETALLE DE PIEZAS POR TRANSACCIÓN ===
    function abrirModalDesglose(logId) {
      const logs = DB.get('logs', []);
      const historical = DB.get('historical_logs_by_date', {});
      
      const searchId = String(logId);
      // Buscar en logs de sesión, o en el histórico de cualquier fecha
      let log = logs.find(l => String(l.id) === searchId);
      if (!log) {
        for (const date in historical) {
          const found = historical[date].find(l => String(l.id) === searchId);
          if (found) {
            log = found;
            break;
          }
        }
      }

      if (!log) {
        mostrarToast("No se encontró el registro de esta transacción.", "error");
        return;
      }

      let friendlyCategory = log.category;
      if (log.category === 'RE-DEPÓSITO_YASTAS') friendlyCategory = 'Re-depósito Yastas';
      else if (log.category === 'TCONECTA_RECARGA_EFECTIVO') friendlyCategory = 'T-Conecta (Recarga Efectivo)';
      else if (log.category === 'TCONECTA_RECARGA_TARJETA') friendlyCategory = 'T-Conecta (Recarga Tarjeta)';
      else if (log.category === 'TCONECTA_RETIRO') friendlyCategory = 'T-Conecta (Retiro Tarjeta)';
      else if (log.category === 'YASTAS_GETNET') friendlyCategory = 'Yastas (Retiro Getnet)';

      document.getElementById('modal-desglose-titulo').innerText = `Detalle: ${friendlyCategory}`;
      document.getElementById('modal-desglose-op').innerText = log.operator;
      document.getElementById('modal-desglose-hora').innerText = `${log.date || ''} ${log.time}`;
      document.getElementById('modal-desglose-monto').innerText = fmt.format(log.amount);
      document.getElementById('modal-desglose-desc').innerText = log.details || '';

      const tbody = document.getElementById('desglose-mov-tbody');
      tbody.innerHTML = '';

      const pieces = log.pieces;
      if (!pieces || Object.keys(pieces).length === 0) {
        document.getElementById('desglose-vacio').classList.remove('hidden');
        document.getElementById('desglose-tabla-container').classList.add('hidden');
      } else {
        document.getElementById('desglose-vacio').classList.add('hidden');
        document.getElementById('desglose-tabla-container').classList.remove('hidden');

        // Ordenar denominaciones descendiente
        const denoms = Object.keys(pieces).map(Number).sort((a, b) => b - a);
        denoms.forEach(d => {
          const qty = pieces[d] || 0;
          if (qty !== 0) {
            const sub = d * qty;
            const isBillete = Denominations.billetes.includes(d);
            const tag = isBillete 
              ? '<span class="bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded text-[10px] font-bold">Billete</span>' 
              : '<span class="bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded text-[10px] font-bold">Moneda</span>';

            const denomLabel = d === 0.5 ? '50¢' : `$${d}`;
            const qtyText = qty > 0 ? `Recibido: +${qty} pzs` : `Entregado: ${qty} pzs`;
            const textClass = qty > 0 ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-rose-600 dark:text-rose-400 font-bold";

            const tr = document.createElement('tr');
            tr.className = "hover:bg-slate-50 dark:hover:bg-slate-800/40 transition duration-150 border-b border-slate-100 dark:border-slate-800";
            tr.innerHTML = `
              <td class="py-2.5 px-4 flex items-center gap-2">
                <span class="w-10 font-bold text-slate-700 dark:text-slate-200">${denomLabel}</span>
                ${tag}
              </td>
              <td class="py-2.5 px-4 text-center ${textClass}">${qtyText}</td>
              <td class="py-2.5 px-4 text-right font-mono font-bold ${textClass}">${fmt.format(sub)}</td>
            `;
            tbody.appendChild(tr);
          }
        });
      }

      document.getElementById('modal-desglose-piezas').classList.remove('hidden');
      lucide.createIcons();
    }

    function cerrarModalDesglose() {
      document.getElementById('modal-desglose-piezas').classList.add('hidden');
    }

    // === TOASTS ===
    function mostrarToast(message, type = 'success') {
      if (window.Swal) {
        const swalIcon = type === 'error' ? 'error' : (type === 'info' ? 'info' : (type === 'warning' ? 'warning' : 'success'));
        const Toast = Swal.mixin({
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3500,
          timerProgressBar: true,
          customClass: {
            popup: 'rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-sans text-xs'
          },
          didOpen: (toast) => {
            toast.addEventListener('mouseenter', Swal.stopTimer);
            toast.addEventListener('mouseleave', Swal.resumeTimer);
          }
        });
        Toast.fire({
          icon: swalIcon,
          title: message
        });
        return;
      }
      const container = document.getElementById('toast-container');
      if (!container) return;
      const toast = document.createElement('div');
      
      let borderCol = 'border-emerald-200 bg-emerald-50 text-emerald-800';
      let icon = 'check-circle';
      if (type === 'error') {
        borderCol = 'border-rose-200 bg-rose-50 text-rose-800';
        icon = 'alert-circle';
      } else if (type === 'info') {
        borderCol = 'border-indigo-200 bg-indigo-50 text-indigo-800';
        icon = 'info';
      }

      toast.className = `flex items-center gap-2 border px-4 py-3 rounded-2xl shadow-lg text-xs font-bold transition-all duration-300 transform translate-y-2 opacity-0 pointer-events-auto ${borderCol}`;
      toast.innerHTML = `
        <i data-lucide="${icon}" class="w-4 h-4"></i>
        <span>${message}</span>
      `;
      
      container.appendChild(toast);
      lucide.createIcons();

      setTimeout(() => {
        toast.classList.remove('translate-y-2', 'opacity-0');
      }, 50);

      setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-1');
        setTimeout(() => {
          toast.remove();
        }, 300);
      }, 3500);
    }

    function mostrarAlertaError(titulo, descripcion) {
      const existing = document.getElementById('error-alert-modal');
      if (existing) existing.remove();

      const modal = document.createElement('div');
      modal.id = 'error-alert-modal';
      modal.className = 'fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 transition-all duration-300';
      modal.innerHTML = `
        <div class="bg-white dark:bg-slate-900 rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-rose-100 dark:border-rose-950/30 flex flex-col items-center text-center space-y-4 transform scale-95 opacity-0 transition-all duration-300">
          <div class="w-16 h-16 bg-rose-50 dark:bg-rose-950/30 text-rose-500 rounded-full flex items-center justify-center shadow-inner">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-alert-triangle"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          </div>
          <div class="space-y-1.5 w-full">
            <h3 class="text-base font-black text-slate-800 dark:text-white uppercase tracking-tight">${titulo}</h3>
            <p class="text-xs font-bold text-slate-500 dark:text-slate-400 leading-relaxed">${descripcion}</p>
          </div>
          <button id="error-alert-close-btn" class="w-full bg-rose-500 hover:bg-rose-600 text-white font-bold py-3 px-4 rounded-xl text-xs transition shadow-md shadow-rose-950/20 uppercase tracking-wider">
            Entendido
          </button>
        </div>
      `;

      document.body.appendChild(modal);

      setTimeout(() => {
        const card = modal.querySelector('div');
        if (card) {
          card.classList.remove('scale-95', 'opacity-0');
          card.classList.add('scale-100', 'opacity-100');
        }
      }, 50);

      const closeBtn = modal.querySelector('#error-alert-close-btn');
      const closeModal = () => {
        const card = modal.querySelector('div');
        if (card) {
          card.classList.remove('scale-100', 'opacity-100');
          card.classList.add('scale-95', 'opacity-0');
        }
        setTimeout(() => {
          modal.remove();
        }, 200);
      };

      closeBtn.addEventListener('click', closeModal);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });
    }

    // ==========================================
    // LÓGICA DE LA CALCULADORA
    // ==========================================
    let calcInput = '0';
    let calcPendingOp = null;
    let calcVal1 = null;
    let calcResetOnNextKey = false;
    let calcHistoryList = [];
    let calcIsLarge = false;

    function abrirModalIvaComision() {
      document.getElementById('modal-iva-comision').classList.remove('hidden');
      const input = document.getElementById('calc-base-val');
      input.value = '';
      document.getElementById('calc-iva-exact').innerText = '$0.00 exacto';
      document.getElementById('calc-iva-rounded').innerText = '$0';
      document.getElementById('calc-com-exact').innerText = '$0.00 exacto';
      document.getElementById('calc-com-rounded').innerText = '$0';
      lucide.createIcons(); // Recargar iconos del modal
      setTimeout(() => input.focus(), 50);
    }

    function cerrarModalIvaComision() {
      document.getElementById('modal-iva-comision').classList.add('hidden');
    }

    function calcularIvaComision() {
      const baseVal = parseFloat(document.getElementById('calc-base-val').value);
      
      const ivaExactEl = document.getElementById('calc-iva-exact');
      const ivaRoundEl = document.getElementById('calc-iva-rounded');
      const comExactEl = document.getElementById('calc-com-exact');
      const comRoundEl = document.getElementById('calc-com-rounded');

      if (isNaN(baseVal) || baseVal <= 0) {
        ivaExactEl.innerText = '$0.00 exacto';
        ivaRoundEl.innerText = '$0';
        comExactEl.innerText = '$0.00 exacto';
        comRoundEl.innerText = '$0';
        return;
      }

      // 1. Con IVA (16%)
      const ivaExact = baseVal * 1.16;
      const ivaRounded = Math.round(ivaExact);

      // 2. Con IVA + Comisión Terminal (2.32%)
      // Para recibir neto (ivaExact) tras comisión terminal: neto / (1 - 0.0232)
      const comExact = ivaExact / (1 - 0.0232);
      const comRounded = Math.round(comExact);

      ivaExactEl.innerText = `${fmt.format(ivaExact)} exacto`;
      ivaRoundEl.innerText = `${fmt.format(ivaRounded).split('.')[0]}`; // sin decimales

      comExactEl.innerText = `${fmt.format(comExact)} exacto`;
      comRoundEl.innerText = `${fmt.format(comRounded).split('.')[0]}`; // sin decimales
    }

    function calcularCambioEfectivo() {
      const modo = document.getElementById('op-cambio-salida-modo-val')?.value || 'sugerido';
      if (modo === 'sugerido' && !isCalculatingSugerido) {
        sugerirCambioEfectivo();
        return;
      }

      // 1. Obtener suma de la entrada (lo que entra a la charola, ingresado en la charola izquierda)
      let totalEntrada = 0;
      const prefix = 'dash';
      const leftInputs = document.querySelectorAll(`.denom-input-field[id^="${prefix}-"]`);
      leftInputs.forEach(inp => {
        const denom = parseFloat(inp.getAttribute('data-denom'));
        const cant = parseInt(inp.value) || 0;
        totalEntrada += denom * cant;
      });

      // 2. Obtener suma de la salida (lo que le entregamos al cliente, ingresado en el panel derecho)
      let totalSalida = 0;
      const idsMap = {
        'cambio-out-1000': 1000,
        'cambio-out-500': 500,
        'cambio-out-200': 200,
        'cambio-out-100': 100,
        'cambio-out-50': 50,
        'cambio-out-20': 20,
        'cambio-out-m10': 10,
        'cambio-out-m5': 5,
        'cambio-out-m2': 2,
        'cambio-out-m1': 1,
        'cambio-out-m05': 0.5
      };

      Object.keys(idsMap).forEach(id => {
        const val = parseInt(document.getElementById(id).value) || 0;
        totalSalida += val * idsMap[id];
      });

      // 3. Actualizar textos de totales si existen
      const totEntradaEl = document.getElementById('cambio-total-entrada');
      const totSalidaEl = document.getElementById('cambio-total-salida');
      if (totEntradaEl) totEntradaEl.innerText = fmt.format(totalEntrada);
      if (totSalidaEl) totSalidaEl.innerText = fmt.format(totalSalida);

      // 4. Comparar y actualizar badge + botón
      const badge = document.getElementById('cambio-status-badge');
      const btnProcesar = document.getElementById('btn-procesar-operacion');

      if (totalEntrada === 0 && totalSalida === 0) {
        if (badge) {
          badge.className = "mt-1.5 p-2.5 rounded-xl text-center text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700";
          badge.innerText = "📌 Ingrese piezas a cambiar en la charola izquierda";
        }
        if (btnProcesar) {
          btnProcesar.disabled = true;
          btnProcesar.classList.add('opacity-50', 'cursor-not-allowed');
          btnProcesar.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Registrar Cambio`;
        }
      } else if (Math.abs(totalEntrada - totalSalida) < 0.01) {
        if (badge) {
          badge.className = "mt-1.5 p-2.5 rounded-xl text-center text-xs font-black bg-emerald-600 text-white shadow-md border border-emerald-700";
          badge.innerText = `✅ CAMBIO CUADRADO EXACTO (${fmt.format(totalEntrada)})`;
        }
        if (btnProcesar) {
          btnProcesar.disabled = false;
          btnProcesar.classList.remove('opacity-50', 'cursor-not-allowed');
          btnProcesar.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Registrar Cambio de ${fmt.format(totalEntrada)}`;
        }
      } else if (totalSalida < totalEntrada) {
        const diff = totalEntrada - totalSalida;
        if (badge) {
          badge.className = "mt-1.5 p-2.5 rounded-xl text-center text-xs font-black bg-amber-500 text-white shadow-md border border-amber-600";
          badge.innerText = `⚠️ FALTA ${fmt.format(diff)} PARA CUADRAR EL CAMBIO`;
        }
        if (btnProcesar) {
          btnProcesar.disabled = true;
          btnProcesar.classList.add('opacity-50', 'cursor-not-allowed');
          btnProcesar.innerHTML = `<i data-lucide="alert-triangle" class="w-4.5 h-4.5 mr-1 inline"></i> Falta ${fmt.format(diff)} para Cuadrar`;
        }
      } else {
        const diff = totalSalida - totalEntrada;
        if (badge) {
          badge.className = "mt-1.5 p-2.5 rounded-xl text-center text-xs font-black bg-rose-600 text-white shadow-md border border-rose-700";
          badge.innerText = `❌ EXCEDE POR ${fmt.format(diff)} (REDUZCA PIEZAS)`;
        }
        if (btnProcesar) {
          btnProcesar.disabled = true;
          btnProcesar.classList.add('opacity-50', 'cursor-not-allowed');
          btnProcesar.innerHTML = `<i data-lucide="x-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Excede por ${fmt.format(diff)}`;
        }
      }
      lucide.createIcons();
    }

    // ==========================================
    // LÓGICA DE RE-DEPÓSITO (OPERACIÓN COMBINADA)
    // ==========================================
    let redepositoRetiros = [];

    function agregarRetiroVirtual() {
      const input = document.getElementById('redep-monto-retiro');
      const val = parseFloat(input.value);
      if (isNaN(val) || val <= 0) {
        mostrarToast("Ingrese un monto de retiro válido mayor a 0.", "error");
        return;
      }
      redepositoRetiros.push(val);
      input.value = '';
      renderListaRetiros();
      calcularDiferenciaRedeposito();
      mostrarToast(`Retiro de ${fmt.format(val)} agregado.`, "success");
    }

    function renderListaRetiros() {
      const container = document.getElementById('redep-lista-retiros');
      const totalLabel = document.getElementById('redep-total-retiros');
      
      if (redepositoRetiros.length === 0) {
        container.innerHTML = `<div class="text-[10px] text-slate-400 italic">No hay retiros agregados</div>`;
        totalLabel.innerText = fmt.format(0);
        return;
      }

      let total = 0;
      let html = '';
      redepositoRetiros.forEach((monto, idx) => {
        total += monto;
        html += `
          <div class="flex justify-between items-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 shadow-2xs">
            <span class="text-xs font-bold text-slate-700 dark:text-slate-300 font-mono">${fmt.format(monto)}</span>
            <button type="button" onclick="eliminarRetiroVirtual(${idx})" class="text-rose-500 hover:text-rose-700 transition flex items-center justify-center p-0.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        `;
      });
      container.innerHTML = html;
      totalLabel.innerText = fmt.format(total);
      lucide.createIcons();
    }

    function eliminarRetiroVirtual(idx) {
      const val = redepositoRetiros[idx];
      redepositoRetiros.splice(idx, 1);
      renderListaRetiros();
      calcularDiferenciaRedeposito();
      mostrarToast(`Retiro de ${fmt.format(val)} eliminado.`, "info");
    }

    let currentModoRedepCambio = 'sugerido';
    let currentSugerenciaRedepCambio = null;
    let redepositoCambioManualPiezas = {};

    function actualizarPiezaCambioManualRedep(input) {
      const denom = parseFloat(input.getAttribute('data-denom'));
      const cant = parseInt(input.value) || 0;
      if (cant > 0) {
        redepositoCambioManualPiezas[denom] = cant;
      } else {
        delete redepositoCambioManualPiezas[denom];
      }
      calcularDiferenciaRedeposito();
    }

    function setRedepCambioModo(modo) {
      currentModoRedepCambio = modo;
      redepositoCambioManualPiezas = {};
      const inputModo = document.getElementById('redep-cambio-modo-val');
      if (inputModo) inputModo.value = modo;

      const btnSugerido = document.getElementById('btn-redep-cambio-sugerido');
      const btnManual = document.getElementById('btn-redep-cambio-manual');

      if (btnSugerido && btnManual) {
        if (modo === 'sugerido') {
          btnSugerido.className = "py-1.5 text-[10px] font-black rounded-lg transition-all shadow-xs bg-amber-600 text-white border border-amber-500";
          btnManual.className = "py-1.5 text-[10px] font-black rounded-lg transition-all text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 bg-transparent border border-transparent";
        } else {
          btnSugerido.className = "py-1.5 text-[10px] font-black rounded-lg transition-all text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 bg-transparent border border-transparent";
          btnManual.className = "py-1.5 text-[10px] font-black rounded-lg transition-all shadow-xs bg-amber-600 text-white border border-amber-500";
        }
      }
      calcularDiferenciaRedeposito();
    }

    function calcularDiferenciaRedeposito() {
      const totalRetiros = redepositoRetiros.reduce((sum, val) => sum + val, 0);
      const charolaSum = getCharolaFisicaTotalSum();
      const inputDeposito = document.getElementById('redep-monto-deposito');
      const depositoDeseado = inputDeposito ? (parseFloat(inputDeposito.value) || 0) : 0;

      const container = document.getElementById('redep-diferencia-container');
      const valorEl = document.getElementById('redep-diferencia-valor');
      const mensajeEl = document.getElementById('redep-diferencia-mensaje');
      const statusBadge = document.getElementById('redep-status-badge');
      const btnProcesar = document.getElementById('btn-procesar-operacion');

      const panelAsistente = document.getElementById('panel-redep-asistente-cambio');
      const resultadoWrapper = document.getElementById('redep-cambio-resultado-wrapper');

      const balances = DB.get('balances', {});
      const saldoTerminal = balances.yastasTerminal || 0;

      if (panelAsistente) panelAsistente.classList.add('hidden');
      container.className = "p-3.5 rounded-2xl border flex flex-col gap-0.5 items-center justify-center text-center transition duration-150";

      if (totalRetiros === 0 && depositoDeseado === 0 && charolaSum === 0) {
        container.classList.add("bg-slate-100", "dark:bg-slate-800", "border-slate-200", "dark:border-slate-700", "text-slate-650");
        valorEl.innerText = "$0.00";
        mensajeEl.innerText = "Configure los montos";
        statusBadge.innerText = "❌ Ingrese montos";
        statusBadge.className = "p-2.5 rounded-xl text-center text-xs font-bold bg-rose-50 dark:bg-rose-950 border border-rose-100 text-rose-600";

        if (btnProcesar) {
          btnProcesar.disabled = true;
          btnProcesar.classList.add('opacity-50', 'cursor-not-allowed');
          btnProcesar.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Autorizar Re-depósito`;
        }
        return;
      }

      if (totalRetiros === 0) {
        container.classList.add("bg-rose-50", "dark:bg-rose-950", "border-rose-200", "text-rose-700");
        valorEl.innerText = "$0.00";
        mensajeEl.innerText = "Sin retiros agregados";
        statusBadge.innerText = "❌ Ingrese al menos un retiro de tarjeta";
        statusBadge.className = "p-2.5 rounded-xl text-center text-xs font-bold bg-rose-50 dark:bg-rose-950 border border-rose-100 text-rose-600";

        if (btnProcesar) {
          btnProcesar.disabled = true;
          btnProcesar.classList.add('opacity-50', 'cursor-not-allowed');
          btnProcesar.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Autorizar Re-depósito`;
        }
        return;
      }

      if (depositoDeseado <= 0) {
        container.classList.add("bg-rose-50", "dark:bg-rose-950", "border-rose-200", "text-rose-700");
        valorEl.innerText = "$0.00";
        mensajeEl.innerText = "Indique el monto a depositar";
        statusBadge.innerText = "❌ Ingrese el Monto del Depósito Deseado";
        statusBadge.className = "p-2.5 rounded-xl text-center text-xs font-bold bg-rose-50 dark:bg-rose-950 border border-rose-100 text-rose-600";

        if (btnProcesar) {
          btnProcesar.disabled = true;
          btnProcesar.classList.add('opacity-50', 'cursor-not-allowed');
          btnProcesar.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Autorizar Re-depósito`;
        }
        return;
      }

      const netoTerminal = depositoDeseado - totalRetiros;
      if (netoTerminal > saldoTerminal) {
        container.classList.add("bg-rose-50", "dark:bg-rose-950", "border-rose-200", "text-rose-700");
        valorEl.innerText = fmt.format(depositoDeseado);
        mensajeEl.innerText = "Supera el saldo disponible en terminal";
        statusBadge.innerText = "❌ Saldo insuficiente en terminal Yastas";
        statusBadge.className = "p-2.5 rounded-xl text-center text-xs font-bold bg-rose-50 dark:bg-rose-950 border border-rose-100 text-rose-600 animate-pulse";

        if (btnProcesar) {
          btnProcesar.disabled = true;
          btnProcesar.classList.add('opacity-50', 'cursor-not-allowed');
          btnProcesar.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Autorizar Re-depósito`;
        }
        return;
      }

      const totalIngresado = totalRetiros + charolaSum;
      const diferencia = Math.round((totalIngresado - depositoDeseado) * 100) / 100;

      valorEl.innerText = fmt.format(charolaSum);

      if (diferencia < 0) {
        const falta = Math.abs(diferencia);
        container.classList.add("bg-amber-50", "dark:bg-amber-950", "border-amber-200", "text-amber-800");
        mensajeEl.innerHTML = `<span class="flex items-center gap-0.5"><i data-lucide="arrow-down-left" class="w-3.5 h-3.5 text-amber-500"></i> Falta efectivo en charola</span>`;
        statusBadge.innerText = `❌ Faltan ${fmt.format(falta)} en la charola para completar`;
        statusBadge.className = "p-2.5 rounded-xl text-center text-xs font-bold bg-amber-50 dark:bg-amber-950 border border-amber-200 text-amber-700";

        if (btnProcesar) {
          btnProcesar.disabled = true;
          btnProcesar.classList.add('opacity-50', 'cursor-not-allowed');
          btnProcesar.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Autorizar Re-depósito`;
        }
      } else if (diferencia === 0) {
        container.classList.add("bg-emerald-50", "dark:bg-emerald-950", "border-emerald-200", "text-emerald-800");
        mensajeEl.innerHTML = `<span class="flex items-center gap-0.5"><i data-lucide="check" class="w-3.5 h-3.5 text-emerald-500"></i> Monto Exacto</span>`;
        statusBadge.innerText = "✅ Listo para autorizar (Sin cambio)";
        statusBadge.className = "p-2.5 rounded-xl text-center text-xs font-bold bg-emerald-50 dark:bg-emerald-950 border border-emerald-100 text-emerald-600";

        if (btnProcesar) {
          btnProcesar.disabled = false;
          btnProcesar.classList.remove('opacity-50', 'cursor-not-allowed');
          btnProcesar.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Autorizar Re-depósito`;
        }
      } else {
        // diferencia > 0: Hay cambio a entregar al cliente
        const montoCambio = diferencia;
        if (panelAsistente) panelAsistente.classList.remove('hidden');

        container.classList.add("bg-indigo-50", "dark:bg-indigo-950", "border-indigo-200", "text-indigo-800");
        mensajeEl.innerHTML = `<span class="flex items-center gap-0.5"><i data-lucide="arrow-up-right" class="w-3.5 h-3.5 text-indigo-500"></i> Entregar cambio al cliente</span>`;

        if (currentModoRedepCambio === 'sugerido') {
          const inventory = DB.get('inventory', {});
          const denomsList = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5];
          let remaining = montoCambio;
          const suggested = {};

          for (let d of denomsList) {
            if (d > remaining) continue;
            let stock = inventory[d] || 0;
            if (stock > 0) {
              let needed = Math.floor(remaining / d);
              let toGive = Math.min(needed, stock);
              if (toGive > 0) {
                suggested[d] = toGive;
                remaining = parseFloat((remaining - toGive * d).toFixed(2));
              }
            }
          }

          let gridHtml = '';
          const activeDenoms = denomsList.filter(d => (suggested[d] || 0) > 0);

          if (activeDenoms.length > 0) {
            activeDenoms.forEach(d => {
              const label = d === 0.5 ? '50¢' : `$${d}`;
              const val = suggested[d];
              gridHtml += `
                <div class="flex flex-col items-center p-1.5 border border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-black rounded-xl transition shadow-2xs">
                  <span class="text-[9px] font-black text-slate-500 dark:text-slate-400 mb-1">${label}</span>
                  <div class="w-full text-center bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg py-1 text-xs font-black text-amber-900 dark:text-amber-100 select-none">
                    ${val}
                  </div>
                </div>
              `;
            });
          } else {
            gridHtml = `
              <div class="col-span-6 text-center py-2 text-xs font-bold text-slate-400">
                Sin piezas sugeridas
              </div>
            `;
          }

          if (remaining <= 0.01) {
            currentSugerenciaRedepCambio = suggested;
            if (resultadoWrapper) {
              resultadoWrapper.innerHTML = `
                <div class="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl p-4 space-y-3">
                  <div class="flex items-center justify-between border-b border-amber-200/60 dark:border-amber-900/30 pb-2">
                    <div>
                      <span class="text-[10px] font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider block">DEVOLUCIÓN DE CAMBIO A CAJA</span>
                      <span class="text-xs text-slate-500 font-bold block mt-0.5">Retiros + Efectivo: ${fmt.format(totalIngresado)} | Depósito: ${fmt.format(depositoDeseado)}</span>
                    </div>
                    <div class="text-right">
                      <span class="text-[8px] font-black text-slate-400 uppercase tracking-wider block">REQUERIDO</span>
                      <span class="text-base font-black text-amber-700 dark:text-amber-400 font-mono">${fmt.format(montoCambio)}</span>
                    </div>
                  </div>

                  <div class="grid grid-cols-6 gap-1.5">
                    ${gridHtml}
                  </div>
                </div>
                <div class="bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 rounded-2xl p-3 text-center">
                  <span class="text-[9px] font-black text-amber-800 dark:text-amber-300 uppercase tracking-wider block mb-0.5">PIEZAS SUGERIDAS DE CAMBIO (AUTO)</span>
                  <span class="text-xl font-black text-amber-950 dark:text-amber-100 font-mono">Entregar: ${fmt.format(montoCambio)}</span>
                </div>
              `;
            }
            statusBadge.innerText = `✅ Listo para autorizar (Cambio: ${fmt.format(montoCambio)})`;
            statusBadge.className = "p-2.5 rounded-xl text-center text-xs font-bold bg-emerald-50 dark:bg-emerald-950 border border-emerald-100 text-emerald-600";

            if (btnProcesar) {
              btnProcesar.disabled = false;
              btnProcesar.classList.remove('opacity-50', 'cursor-not-allowed');
              btnProcesar.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Autorizar Re-depósito`;
            }
          } else {
            currentSugerenciaRedepCambio = null;
            if (resultadoWrapper) {
              resultadoWrapper.innerHTML = `
                <div class="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl p-4 space-y-3">
                  <div class="flex items-center justify-between border-b border-amber-200/60 dark:border-amber-900/30 pb-2">
                    <div>
                      <span class="text-[10px] font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider block">DEVOLUCIÓN DE CAMBIO A CAJA</span>
                      <span class="text-xs text-slate-500 font-bold block mt-0.5">Retiros + Efectivo: ${fmt.format(totalIngresado)} | Depósito: ${fmt.format(depositoDeseado)}</span>
                    </div>
                    <div class="text-right">
                      <span class="text-[8px] font-black text-slate-400 uppercase tracking-wider block">REQUERIDO</span>
                      <span class="text-base font-black text-amber-700 dark:text-amber-400 font-mono">${fmt.format(montoCambio)}</span>
                    </div>
                  </div>

                  <div class="grid grid-cols-6 gap-1.5">
                    ${gridHtml}
                  </div>
                </div>
                <div class="bg-rose-100/80 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 rounded-2xl p-3 text-center">
                  <span class="text-[9px] font-black text-rose-800 dark:text-rose-300 uppercase tracking-wider block mb-0.5">⚠️ SIN PIEZAS SUFICIENTES EN INVENTARIO</span>
                  <span class="text-xs font-bold text-rose-900 dark:text-rose-200">Falta stock para cubrir ${fmt.format(montoCambio)} de cambio</span>
                </div>
              `;
            }
            statusBadge.innerText = `⚠️ Sin piezas suficientes para cambio (${fmt.format(montoCambio)})`;
            statusBadge.className = "p-2.5 rounded-xl text-center text-xs font-bold bg-amber-50 dark:bg-amber-950 border border-amber-200 text-amber-700";

            if (btnProcesar) {
              btnProcesar.disabled = true;
              btnProcesar.classList.add('opacity-50', 'cursor-not-allowed');
              btnProcesar.innerHTML = `<i data-lucide="alert-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Sin Stock de Cambio`;
            }
          }
        } else {
          // Modo Manual (Charola / Desglose)
          currentSugerenciaRedepCambio = null;
          const denoms = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5];
          let gridHtml = '';
          denoms.forEach(d => {
            const label = d === 0.5 ? '50¢' : `$${d}`;
            const val = redepositoCambioManualPiezas[d] || '';
            gridHtml += `
              <div class="flex flex-col items-center p-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl transition">
                <span class="text-[9px] font-black text-slate-500 dark:text-slate-400 mb-1">${label}</span>
                <input type="number" data-denom="${d}" value="${val}" placeholder="0" min="0" oninput="actualizarPiezaCambioManualRedep(this)" class="w-full text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg py-1 text-xs font-black text-slate-800 dark:text-white focus:ring-2 focus:ring-amber-500">
              </div>
            `;
          });

          let sumManualCambio = 0;
          Object.keys(redepositoCambioManualPiezas).forEach(d => {
            sumManualCambio += parseFloat(d) * (parseInt(redepositoCambioManualPiezas[d]) || 0);
          });

          let statusHtml = '';
          if (sumManualCambio < montoCambio) {
            const falta = Math.round((montoCambio - sumManualCambio) * 100) / 100;
            statusHtml = `
              <div class="bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 rounded-2xl p-3 text-center">
                <span class="text-[9px] font-black text-amber-800 dark:text-amber-300 uppercase tracking-wider block mb-0.5">FALTA INGRESAR ${fmt.format(falta)} A LA CAJA</span>
                <span class="text-xl font-black text-amber-950 dark:text-amber-100 font-mono">Devuelto: ${fmt.format(sumManualCambio)} / ${fmt.format(montoCambio)}</span>
              </div>
            `;
            statusBadge.innerText = `❌ Falta ingresar piezas de cambio (${fmt.format(sumManualCambio)} / ${fmt.format(montoCambio)})`;
            statusBadge.className = "p-2.5 rounded-xl text-center text-xs font-bold bg-amber-50 dark:bg-amber-950 border border-amber-200 text-amber-700";

            if (btnProcesar) {
              btnProcesar.disabled = true;
              btnProcesar.classList.add('opacity-50', 'cursor-not-allowed');
              btnProcesar.innerHTML = `<i data-lucide="alert-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Falta Cambio (${fmt.format(falta)})`;
            }
          } else if (sumManualCambio === montoCambio) {
            statusHtml = `
              <div class="bg-emerald-100/80 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-2xl p-3 text-center">
                <span class="text-[9px] font-black text-emerald-800 dark:text-emerald-300 uppercase tracking-wider block mb-0.5">CAMBIO CAPTURADO CORRECTAMENTE</span>
                <span class="text-xl font-black text-emerald-950 dark:text-emerald-100 font-mono">Devuelto: ${fmt.format(sumManualCambio)} / ${fmt.format(montoCambio)}</span>
              </div>
            `;
            statusBadge.innerText = `✅ Listo para autorizar (Cambio manual: ${fmt.format(montoCambio)})`;
            statusBadge.className = "p-2.5 rounded-xl text-center text-xs font-bold bg-emerald-50 dark:bg-emerald-950 border border-emerald-100 text-emerald-600";

            if (btnProcesar) {
              btnProcesar.disabled = false;
              btnProcesar.classList.remove('opacity-50', 'cursor-not-allowed');
              btnProcesar.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Autorizar Re-depósito`;
            }
          } else {
            const sobra = Math.round((sumManualCambio - montoCambio) * 100) / 100;
            statusHtml = `
              <div class="bg-rose-100/80 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 rounded-2xl p-3 text-center">
                <span class="text-[9px] font-black text-rose-800 dark:text-rose-300 uppercase tracking-wider block mb-0.5">⚠️ TE EXCEDISTE POR ${fmt.format(sobra)} EN EL CAMBIO</span>
                <span class="text-xl font-black text-rose-950 dark:text-rose-100 font-mono">Devuelto: ${fmt.format(sumManualCambio)} / ${fmt.format(montoCambio)}</span>
              </div>
            `;
            statusBadge.innerText = `⚠️ Excedido por ${fmt.format(sobra)} en piezas de cambio`;
            statusBadge.className = "p-2.5 rounded-xl text-center text-xs font-bold bg-rose-50 dark:bg-rose-950 border border-rose-200 text-rose-600";

            if (btnProcesar) {
              btnProcesar.disabled = true;
              btnProcesar.classList.add('opacity-50', 'cursor-not-allowed');
              btnProcesar.innerHTML = `<i data-lucide="x-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Excedido en ${fmt.format(sobra)}`;
            }
          }

          if (resultadoWrapper) {
            resultadoWrapper.innerHTML = `
              <div class="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl p-4 space-y-3">
                <div class="flex items-center justify-between border-b border-amber-200/60 dark:border-amber-900/30 pb-2">
                  <div>
                    <span class="text-[10px] font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider block">DEVOLUCIÓN DE CAMBIO A CAJA (MANUAL)</span>
                    <span class="text-xs text-slate-500 font-bold block mt-0.5">Retiros + Efectivo: ${fmt.format(totalIngresado)} | Depósito: ${fmt.format(depositoDeseado)}</span>
                  </div>
                  <div class="text-right">
                    <span class="text-[8px] font-black text-slate-400 uppercase tracking-wider block">REQUERIDO</span>
                    <span class="text-base font-black text-amber-700 dark:text-amber-400 font-mono">${fmt.format(montoCambio)}</span>
                  </div>
                </div>

                <div class="grid grid-cols-6 gap-1.5">
                  ${gridHtml}
                </div>
              </div>
              ${statusHtml}
            `;
          }
        }
      }
      lucide.createIcons();
    }

    function getCharolaFisicaTotalSum() {
      let sum = 0;
      const inputs = document.querySelectorAll('.denom-input-field[id^="dash-"]');
      inputs.forEach(inp => {
        const denom = parseFloat(inp.getAttribute('data-denom'));
        const cant = parseInt(inp.value) || 0;
        sum += denom * cant;
      });
      return sum;
    }

    let currentSugerenciaCambio = null;
    let currentModoCambio = 'sugerido';
    let currentManualCambioPieces = {};
    let currentModoRetiro = 'sugerido';
    let currentTipoRetiroYastas = 'normal'; // 'normal' | 'getnet' -- SIEMPRE debe volver a 'normal' por defecto (ver limpiarDesglose)
    let currentSugerenciaRetiro = null;
    let currentDevolucionRetiro = {};
    let devolucionBovedaOrigen = 'charola'; // 'charola' | 'externo'

    function setDevolucionBovedaOrigen(origen) {
      devolucionBovedaOrigen = origen;
      calcularRetiroOperacion();
    }

    function setDevolucionRetiroInput(denom, val) {
      const dKey = String(denom);
      const parsed = parseInt(val, 10);
      if (isNaN(parsed) || parsed <= 0) {
        delete currentDevolucionRetiro[dKey];
      } else {
        currentDevolucionRetiro[dKey] = parsed;
      }
      calcularRetiroOperacion();
    }

    function setCambioModo(modo) {
      currentModoCambio = modo;
      const valInput = document.getElementById('op-cambio-modo-val');
      if (valInput) valInput.value = modo;

      const btnSugerido = document.getElementById('btn-cambio-sugerido');
      const btnManual = document.getElementById('btn-cambio-manual');

      if (btnSugerido && btnManual) {
        if (modo === 'sugerido') {
          btnSugerido.className = 'py-1.5 text-[10px] font-black rounded-lg transition-all shadow-xs bg-amber-600 text-white border border-amber-500';
          btnManual.className = 'py-1.5 text-[10px] font-black rounded-lg transition-all text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 bg-transparent border border-transparent';
        } else {
          btnManual.className = 'py-1.5 text-[10px] font-black rounded-lg transition-all shadow-xs bg-amber-600 text-white border border-amber-500';
          btnSugerido.className = 'py-1.5 text-[10px] font-black rounded-lg transition-all text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 bg-transparent border border-transparent';
        }
      }
      calcularCambioOperacion();
    }

    function calcularCambioOperacion() {
      const srv = document.getElementById('op-service').value;
      const isIngreso = currentOpType === 'ingreso';
      const isRecarga = currentOpType === 'recarga';
      
      let isPhysical = false;
      if (srv === 'yastas') {
        if (isIngreso) isPhysical = true;
        if (isRecarga) {
          const metodo = document.getElementById('op-metodo-recarga-val')?.value || 'efectivo';
          if (metodo === 'efectivo') isPhysical = true;
        }
      } else if (srv === 'tconecta') {
        if (isIngreso) {
          const metodo = document.getElementById('op-metodo-recarga-val')?.value || 'efectivo';
          if (metodo === 'efectivo') isPhysical = true;
        }
      } else if (srv === 'meli') {
        const modo = document.getElementById('op-modo-meli-val')?.value || 'tienda';
        if (isIngreso && modo === 'tienda') isPhysical = true;
      } else if (srv === 'capital') {
        if (isIngreso && modoAnexarCapital === 'efectivo') isPhysical = true;
      }
      
      const panel = document.getElementById('panel-calculadora-cambio');
      const panelOrigen = document.getElementById('panel-origen-efectivo');
      const btn = document.getElementById('btn-procesar-operacion');
      if (!panel) return;

      if (!sessionActive || (!isIngreso && !isRecarga) || !isPhysical) {
        panel.classList.add('hidden');
        currentSugerenciaCambio = null;
        const modoContainer = document.getElementById('op-cambio-modo-container');
        if (modoContainer) modoContainer.classList.add('hidden');
        if (panelOrigen) {
          if (isPhysical && sessionActive) {
            panelOrigen.classList.add('hidden'); 
          } else if (sessionActive && srv === 'caja') {
            panelOrigen.classList.remove('hidden'); 
          } else {
            panelOrigen.classList.add('hidden');
          }
        }
        return;
      }

      panel.classList.remove('hidden');
      if (panelOrigen) panelOrigen.classList.add('hidden');

      const hideCalculatorAmountInput = isRecarga || (srv === 'tconecta' && isIngreso);

      // Mover dinámicamente el panel dentro de la tarjeta de recarga o al contenedor original
      if (hideCalculatorAmountInput) {
        const targetParent = document.getElementById('panel-yastas-recarga');
        if (targetParent && panel.parentElement !== targetParent) {
          targetParent.appendChild(panel);
        }
        panel.className = "space-y-4 pt-4 border-t border-slate-200 dark:border-slate-700 mt-2";
      } else {
        const originalParent = document.getElementById('op-formulario-contenedor');
        const sibling = document.getElementById('panel-yastas-recarga');
        if (originalParent && sibling && panel.parentElement !== originalParent) {
          originalParent.insertBefore(panel, sibling);
        }
        panel.className = "bg-amber-50/40 border border-amber-200 dark:border-amber-900/30 rounded-2xl p-5 space-y-4";
      }

      const tituloSpan = document.getElementById('op-cambio-titulo');
      if (tituloSpan) {
        tituloSpan.innerText = isRecarga ? 'Calculadora de Cambio (Recargas)' : 'Calculadora de Cambio (Depósitos)';
      }

      const montoInputContainer = document.getElementById('op-cambio-monto-input-container');
      const inputsGrid = document.getElementById('op-cambio-inputs-grid');

      if (montoInputContainer && inputsGrid) {
        if (hideCalculatorAmountInput) {
          montoInputContainer.classList.add('hidden');
          inputsGrid.classList.remove('grid-cols-2');
          inputsGrid.classList.add('grid-cols-1');
        } else {
          montoInputContainer.classList.remove('hidden');
          inputsGrid.classList.remove('grid-cols-1');
          inputsGrid.classList.add('grid-cols-2');
        }
      }

      // Calcular Efectivo Recibido (suma de la charola)
      let sumRecibido = 0;
      const inputs = document.querySelectorAll('.denom-input-field[id^="dash-"]');
      inputs.forEach(inp => {
        const denom = parseFloat(inp.getAttribute('data-denom'));
        const cant = parseInt(inp.value) || 0;
        sumRecibido += denom * cant;
      });

      document.getElementById('op-cambio-recibido-label').innerText = fmt.format(sumRecibido);

      // Leer Monto del Depósito/Recarga
      let montoDep = 0;
      if (isRecarga || (srv === 'tconecta' && isIngreso)) {
        const inputRec = document.getElementById('op-recarga-monto');
        montoDep = inputRec ? (parseFloat(inputRec.value) || 0) : 0;
      } else {
        const inputDep = document.getElementById('op-cambio-deposito');
        montoDep = inputDep ? (parseFloat(inputDep.value) || 0) : 0;
      }

      const resultadoWrapper = document.getElementById('op-cambio-resultado-wrapper');
      const modoContainer = document.getElementById('op-cambio-modo-container');

      if (modoContainer) {
        if (montoDep > 0 && sumRecibido > montoDep) {
          modoContainer.classList.remove('hidden');
        } else {
          modoContainer.classList.add('hidden');
        }
      }
      
      if (montoDep > 0) {
        resultadoWrapper.classList.remove('hidden');

        // CASO A: Falta dinero por ingresar
        if (sumRecibido < montoDep) {
          currentSugerenciaCambio = null;
          const falta = parseFloat((montoDep - sumRecibido).toFixed(2));
          
          resultadoWrapper.innerHTML = `
            <div class="text-center py-4 bg-rose-50 border border-rose-200 rounded-2xl shadow-xs">
              <span class="text-[10px] font-black text-rose-500 uppercase tracking-wider block mb-1">Falta por ingresar en charola</span>
              <span class="text-3xl font-black text-rose-600">${fmt.format(falta)}</span>
            </div>
            <div class="space-y-2 mt-3">
              <span class="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Billetes y monedas a entregar (Sugerido):</span>
              <div id="op-cambio-sugerencia-piezas" class="grid grid-cols-2 gap-2">
                <div class="col-span-2 text-center py-3 text-slate-400 font-bold text-xs">
                  Esperando que ingrese el resto de billetes/monedas...
                </div>
              </div>
            </div>
          `;
          
          if (btn) {
            btn.disabled = true;
            btn.classList.add('opacity-50', 'cursor-not-allowed');
            btn.innerHTML = `<i data-lucide="alert-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Falta Efectivo (${fmt.format(falta)})`;
          }
        }
        // CASO B: Efectivo cuadrado exacto
        else if (Math.abs(sumRecibido - montoDep) < 0.01) {
          currentSugerenciaCambio = null;
          
          resultadoWrapper.innerHTML = `
            <div class="text-center py-4 bg-emerald-50 border border-emerald-200 rounded-2xl shadow-xs">
              <span class="text-[10px] font-black text-emerald-600 uppercase tracking-wider block mb-1">Efectivo Cuadrado Exacto</span>
              <span class="text-3xl font-black text-emerald-600">${fmt.format(sumRecibido)}</span>
            </div>
            <div class="space-y-2 mt-3">
              <span class="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Billetes y monedas a entregar (Sugerido):</span>
              <div id="op-cambio-sugerencia-piezas" class="grid grid-cols-2 gap-2">
                <div class="col-span-2 text-center py-3 text-emerald-600 font-black text-xs bg-emerald-50/40 rounded-xl border border-emerald-100">
                  ¡Monto exacto! No se requiere dar cambio.
                </div>
              </div>
            </div>
          `;
          
          if (btn) {
            btn.disabled = false;
            btn.classList.remove('opacity-50', 'cursor-not-allowed');
            btn.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Registrar ${fmt.format(montoDep)}`;
          }
        }
        // CASO C: Se requiere dar cambio al cliente
        else {
          const cambio = parseFloat((sumRecibido - montoDep).toFixed(2));
          const denoms = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5];

          if (currentModoCambio === 'manual') {
            let gridHtml = '';
            denoms.forEach(d => {
              const label = d === 0.5 ? '50¢' : `$${d}`;
              const val = currentManualCambioPieces[d] || '';
              gridHtml += `
                <div class="flex flex-col items-center p-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl transition focus-within:border-amber-500">
                  <span class="text-[9px] font-black text-slate-500 dark:text-slate-400 mb-1">${label}</span>
                  <input type="number" data-denom="${d}" value="${val}" placeholder="0" min="0" oninput="actualizarCambioManual()" class="manual-change-input w-full text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg py-1 text-xs font-black text-slate-800 dark:text-white focus:ring-2 focus:ring-amber-500">
                </div>
              `;
            });

            resultadoWrapper.innerHTML = `
              <div class="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl p-4 space-y-3">
                <div class="flex items-center justify-between border-b border-amber-200/60 dark:border-amber-900/30 pb-2">
                  <div>
                    <span class="text-[10px] font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider block">DEVOLUCIÓN DE CAMBIO A CAJA</span>
                    <span class="text-xs text-slate-500 font-bold block mt-0.5">Recibido: ${fmt.format(sumRecibido)} | Depósito: ${fmt.format(montoDep)}</span>
                  </div>
                  <div class="text-right">
                    <span class="text-[8px] font-black text-slate-400 uppercase tracking-wider block">REQUERIDO</span>
                    <span class="text-base font-black text-amber-700 dark:text-amber-400 font-mono">${fmt.format(cambio)}</span>
                  </div>
                </div>

                <div class="grid grid-cols-6 gap-1.5">
                  ${gridHtml}
                </div>
              </div>
              <div id="op-cambio-manual-status" class="bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 rounded-2xl p-3 text-center">
                <!-- Actualizado dinámicamente -->
              </div>
            `;
            actualizarCambioManual();
          } else {
            // Modo Sugerido (Auto)
            const inventory = DB.get('inventory', {});
            let remaining = cambio;
            const suggested = {};

            for (let d of denoms) {
              if (d > remaining) continue;
              let stock = inventory[d] || 0;
              if (stock > 0) {
                let needed = Math.floor(remaining / d);
                let toGive = Math.min(needed, stock);
                if (toGive > 0) {
                  suggested[d] = toGive;
                  remaining = parseFloat((remaining - toGive * d).toFixed(2));
                }
              }
            }

            let gridHtml = '';
            const activeDenoms = denoms.filter(d => (suggested[d] || 0) > 0);

            if (activeDenoms.length > 0) {
              activeDenoms.forEach(d => {
                const label = d === 0.5 ? '50¢' : `$${d}`;
                const val = suggested[d];
                gridHtml += `
                  <div class="flex flex-col items-center p-1.5 border border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-black rounded-xl transition shadow-2xs">
                    <span class="text-[9px] font-black text-slate-500 dark:text-slate-400 mb-1">${label}</span>
                    <div class="w-full text-center bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg py-1 text-xs font-black text-amber-900 dark:text-amber-100 select-none">
                      ${val}
                    </div>
                  </div>
                `;
              });
            } else {
              gridHtml = `
                <div class="col-span-6 text-center py-2 text-xs font-bold text-slate-400">
                  Sin piezas sugeridas
                </div>
              `;
            }

            if (remaining <= 0.01) {
              currentSugerenciaCambio = suggested;
              resultadoWrapper.innerHTML = `
                <div class="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl p-4 space-y-3">
                  <div class="flex items-center justify-between border-b border-amber-200/60 dark:border-amber-900/30 pb-2">
                    <div>
                      <span class="text-[10px] font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider block">DEVOLUCIÓN DE CAMBIO A CAJA</span>
                      <span class="text-xs text-slate-500 font-bold block mt-0.5">Recibido: ${fmt.format(sumRecibido)} | Depósito: ${fmt.format(montoDep)}</span>
                    </div>
                    <div class="text-right">
                      <span class="text-[8px] font-black text-slate-400 uppercase tracking-wider block">REQUERIDO</span>
                      <span class="text-base font-black text-amber-700 dark:text-amber-400 font-mono">${fmt.format(cambio)}</span>
                    </div>
                  </div>

                  <div class="grid grid-cols-6 gap-1.5">
                    ${gridHtml}
                  </div>
                </div>
                <div class="bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 rounded-2xl p-3 text-center">
                  <span class="text-[9px] font-black text-amber-800 dark:text-amber-300 uppercase tracking-wider block mb-0.5">PIEZAS SUGERIDAS DE CAMBIO (AUTO)</span>
                  <span class="text-xl font-black text-amber-950 dark:text-amber-100 font-mono">Entregar: ${fmt.format(cambio)}</span>
                </div>
              `;

              if (btn) {
                btn.disabled = false;
                btn.classList.remove('opacity-50', 'cursor-not-allowed');
                btn.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Registrar ${fmt.format(montoDep)}`;
              }
            } else {
              currentSugerenciaCambio = null;
              resultadoWrapper.innerHTML = `
                <div class="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl p-4 space-y-3">
                  <div class="flex items-center justify-between border-b border-amber-200/60 dark:border-amber-900/30 pb-2">
                    <div>
                      <span class="text-[10px] font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider block">DEVOLUCIÓN DE CAMBIO A CAJA</span>
                      <span class="text-xs text-slate-500 font-bold block mt-0.5">Recibido: ${fmt.format(sumRecibido)} | Depósito: ${fmt.format(montoDep)}</span>
                    </div>
                    <div class="text-right">
                      <span class="text-[8px] font-black text-slate-400 uppercase tracking-wider block">REQUERIDO</span>
                      <span class="text-base font-black text-amber-700 dark:text-amber-400 font-mono">${fmt.format(cambio)}</span>
                    </div>
                  </div>

                  <div class="grid grid-cols-6 gap-1.5">
                    ${gridHtml}
                  </div>
                </div>
                <div class="bg-rose-100/80 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 rounded-2xl p-3 text-center">
                  <span class="text-[9px] font-black text-rose-800 dark:text-rose-300 uppercase tracking-wider block mb-0.5">⚠️ SIN PIEZAS SUFICIENTES EN INVENTARIO</span>
                  <span class="text-xs font-bold text-rose-900 dark:text-rose-200">Falta stock para cubrir ${fmt.format(cambio)} de cambio</span>
                </div>
              `;

              if (btn) {
                btn.disabled = true;
                btn.classList.add('opacity-50', 'cursor-not-allowed');
                btn.innerHTML = `<i data-lucide="alert-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Sin Stock de Cambio`;
              }
            }
          }
        }
      } else {
        // Caso: No se ha ingresado el monto de depósito (Obligatorio)
        resultadoWrapper.classList.remove('hidden');
        currentSugerenciaCambio = null;

        resultadoWrapper.innerHTML = `
          <div class="col-span-2 text-center py-4 bg-amber-50/60 border border-amber-200 rounded-2xl text-amber-800 font-bold text-xs shadow-sm">
            ⚠️ Por favor, ingrese el monto a depositar en el campo de arriba para iniciar.
          </div>
        `;

        if (btn) {
          btn.disabled = true;
          btn.classList.add('opacity-50', 'cursor-not-allowed');
          btn.innerHTML = `<i data-lucide="alert-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Ingrese Monto a Depositar`;
        }
      }
      lucide.createIcons();
    }

    function actualizarCambioManual() {
      const srv = document.getElementById('op-service').value;
      const isIngreso = currentOpType === 'ingreso';
      const isRecarga = currentOpType === 'recarga';
      
      let sumRecibido = 0;
      const inputsLeft = document.querySelectorAll('.denom-input-field[id^="dash-"]');
      inputsLeft.forEach(inp => {
        sumRecibido += parseFloat(inp.getAttribute('data-denom')) * (parseInt(inp.value) || 0);
      });

      let montoDep = 0;
      if (isRecarga || (srv === 'tconecta' && isIngreso)) {
        const inputRec = document.getElementById('op-recarga-monto');
        montoDep = inputRec ? (parseFloat(inputRec.value) || 0) : 0;
      } else {
        const inputDep = document.getElementById('op-cambio-deposito');
        montoDep = inputDep ? (parseFloat(inputDep.value) || 0) : 0;
      }

      const cambioRequerido = parseFloat((sumRecibido - montoDep).toFixed(2));

      let sumManual = 0;
      const localPieces = {};
      const inputsManual = document.querySelectorAll('.manual-change-input');
      
      let errorStock = false;
      let denomError = '';
      const inventory = DB.get('inventory', {});

      inputsManual.forEach(inp => {
        const denom = parseFloat(inp.getAttribute('data-denom'));
        const cant = parseInt(inp.value) || 0;
        sumManual += denom * cant;
        localPieces[denom] = cant;
        
        if (cant > (inventory[denom] || 0)) {
          errorStock = true;
          denomError = denom === 0.5 ? '50¢' : `$${denom}`;
        }
      });

      currentManualCambioPieces = localPieces;

      const statusDiv = document.getElementById('op-cambio-manual-status');
      const btn = document.getElementById('btn-procesar-operacion');

      if (errorStock) {
        currentSugerenciaCambio = null;
        if (statusDiv) {
          statusDiv.innerHTML = `
            <span class="text-[9px] font-black text-rose-800 dark:text-rose-300 uppercase tracking-wider block mb-0.5">STOCK INSUFICIENTE DE ${denomError}</span>
            <span class="text-xs font-bold text-rose-900 dark:text-rose-200">No cuentas con suficientes piezas en caja para entregar.</span>
          `;
          statusDiv.className = "bg-rose-100/80 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 rounded-2xl p-3 text-center";
        }
        if (btn) {
          btn.disabled = true;
          btn.classList.add('opacity-50', 'cursor-not-allowed');
          btn.innerHTML = `<i data-lucide="alert-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Stock Insuficiente`;
        }
      } else if (Math.abs(sumManual - cambioRequerido) < 0.01) {
        currentSugerenciaCambio = localPieces; 
        if (statusDiv) {
          statusDiv.innerHTML = `
            <span class="text-[9px] font-black text-emerald-800 dark:text-emerald-300 uppercase tracking-wider block mb-0.5">CAMBIO CAPTURADO CORRECTAMENTE</span>
            <span class="text-xl font-black text-emerald-950 dark:text-emerald-100 font-mono">Devuelto: ${fmt.format(sumManual)} / ${fmt.format(cambioRequerido)}</span>
          `;
          statusDiv.className = "bg-emerald-100/80 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-2xl p-3 text-center";
        }
        if (btn) {
          btn.disabled = false;
          btn.classList.remove('opacity-50', 'cursor-not-allowed');
          btn.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Registrar ${fmt.format(montoDep)}`;
        }
      } else {
        currentSugerenciaCambio = null;
        const diff = parseFloat((cambioRequerido - sumManual).toFixed(2));
        if (diff > 0) {
          btn.disabled = true;
          btn.classList.add('opacity-50', 'cursor-not-allowed');
          btn.innerHTML = `<i data-lucide="alert-circle" class="w-4.5 h-4.5 mr-1 inline"></i> ${btnText}`;
        }
      }
      lucide.createIcons();
    }

    function toggleCharolaInputs(disabled) {
      const activeSrv = (document.getElementById('op-service') && document.getElementById('op-service').value) || 'yastas';
      const inputs = document.querySelectorAll('.denom-input-field[id^="dash-"]');
      inputs.forEach(inp => {
        inp.disabled = disabled;
        inp.value = disabled ? 0 : inp.value; // Reset value when blocking
        if (disabled) {
          inp.classList.add('bg-slate-100', 'text-slate-300', 'cursor-not-allowed');
          inp.classList.remove('focus:border-indigo-500');
        } else {
          inp.classList.remove('bg-slate-100', 'text-slate-300', 'cursor-not-allowed');
          inp.classList.add('focus:border-indigo-500');
        }
      });

      // Overlay visual sobre la sección completa de charola
      const charolaSection = document.getElementById('charola-section');
      if (charolaSection) {
        let overlay = document.getElementById('charola-lock-overlay');
        if (disabled) {
          charolaSection.style.opacity = '0.4';
          charolaSection.style.pointerEvents = 'none';
          charolaSection.style.userSelect = 'none';
          const serviceOverlayColors = {
            'yastas': 'bg-purple-600/90',
            'banorte': 'bg-rose-600/90',
            'meli': 'bg-amber-600/90',
            'bbva': 'bg-blue-700/90',
            'tconecta': 'bg-sky-600/90',
            'capital': 'bg-teal-600/90',
            'caja': 'bg-slate-700/90',
            'cambio': 'bg-amber-600/90'
          };
          const bgClass = serviceOverlayColors[activeSrv] || 'bg-indigo-600/90';

          if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'charola-lock-overlay';
            overlay.className = 'absolute inset-0 flex items-center justify-center z-10';
            overlay.innerHTML = `
              <div class="${bgClass} text-white px-5 py-3 rounded-2xl shadow-lg flex items-center gap-2 backdrop-blur-sm">
                <i data-lucide="lock" class="w-5 h-5"></i>
                <span class="text-xs font-black uppercase tracking-wider">Modo Sugerido Activo</span>
              </div>
            `;
            charolaSection.style.position = 'relative';
            charolaSection.appendChild(overlay);
            lucide.createIcons();
          } else {
            const badge = overlay.querySelector('div');
            if (badge) badge.className = `${bgClass} text-white px-5 py-3 rounded-2xl shadow-lg flex items-center gap-2 backdrop-blur-sm`;
          }
        } else {
          charolaSection.style.opacity = '1';
          charolaSection.style.pointerEvents = 'auto';
          charolaSection.style.userSelect = 'auto';
          if (overlay) overlay.remove();
        }
      }
    }

    function setRetiroModo(modo) {
      currentModoRetiro = modo;
      document.getElementById('op-retiro-modo-val').value = modo;
      
      const btnSugerido = document.getElementById('btn-retiro-sugerido');
      const btnManual = document.getElementById('btn-retiro-manual');
      
      if (!btnSugerido || !btnManual) return;
      
      if (modo === 'sugerido') {
        btnSugerido.className = "py-1.5 text-[10px] font-black rounded-lg transition-all shadow-xs bg-indigo-600 text-white border border-indigo-500";
        btnManual.className = "py-1.5 text-[10px] font-black rounded-lg transition-all text-slate-600 hover:bg-slate-200 bg-transparent";
      } else {
        btnSugerido.className = "py-1.5 text-[10px] font-black rounded-lg transition-all text-slate-600 hover:bg-slate-200 bg-transparent";
        btnManual.className = "py-1.5 text-[10px] font-black rounded-lg transition-all shadow-xs bg-indigo-600 text-white border border-indigo-500";
      }
      
      // Limpiar inputs de la charola pero conservar el monto del retiro
      const inputs = document.querySelectorAll('.denom-input-field[id^="dash-"]');
      inputs.forEach(inp => inp.value = '');
      
      calcularTotalLocal();
      calcularRetiroOperacion();
    }

    function setTipoRetiroYastas(tipo) {
      currentTipoRetiroYastas = tipo;
      const input = document.getElementById('op-retiro-tipo-val');
      if (input) input.value = tipo;

      const btnNormal = document.getElementById('btn-retiro-tipo-normal');
      const btnGetnet = document.getElementById('btn-retiro-tipo-getnet');
      if (!btnNormal || !btnGetnet) return;

      if (tipo === 'getnet') {
        btnNormal.className = "py-1.5 text-[10px] font-black rounded-lg transition-all text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 bg-transparent";
        btnGetnet.className = "py-1.5 text-[10px] font-black rounded-lg transition-all shadow-xs bg-violet-600 text-white border border-violet-500";
      } else {
        btnNormal.className = "py-1.5 text-[10px] font-black rounded-lg transition-all shadow-xs bg-indigo-600 text-white border border-indigo-500";
        btnGetnet.className = "py-1.5 text-[10px] font-black rounded-lg transition-all text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 bg-transparent";
      }
    }

    function calcularRetiroOperacion() {
      const srv = document.getElementById('op-service').value;
      const isRetiro = currentOpType === 'salida';
      const isPhysical = (srv === 'yastas' || srv === 'bbva' || srv === 'capital' || srv === 'tconecta' || srv === 'caja' || (srv === 'meli' && document.getElementById('op-modo-meli-val').value === 'tienda'));
      
      const panel = document.getElementById('panel-calculadora-retiro');
      const panelOrigen = document.getElementById('panel-origen-efectivo');
      const btn = document.getElementById('btn-procesar-operacion');
      if (!panel) return;

      if (!sessionActive || !isRetiro || !isPhysical) {
        panel.classList.add('hidden');
        const tipoRetiroWrapperEarly = document.getElementById('wrapper-retiro-tipo-yastas');
        if (tipoRetiroWrapperEarly) tipoRetiroWrapperEarly.classList.add('hidden');
        currentSugerenciaRetiro = null;
        toggleCharolaInputs(false); // Asegurar que quede habilitada para otros servicios
        if (panelOrigen) {
          if (isPhysical && sessionActive && srv !== 'caja') {
            panelOrigen.classList.add('hidden'); // Siempre oculto para Yastas/Meli
          } else if (sessionActive && srv === 'caja' && !isRetiro) {
            panelOrigen.classList.remove('hidden'); // Mostrar para Bóveda en depósito
          } else {
            panelOrigen.classList.add('hidden');
          }
        }
        return;
      }

      panel.classList.remove('hidden');
      if (panelOrigen) panelOrigen.classList.add('hidden'); // Ocultar siempre el duplicado

      // Selector Normal/Getnet: solo visible para retiros de Yastas
      const tipoRetiroWrapper = document.getElementById('wrapper-retiro-tipo-yastas');
      if (tipoRetiroWrapper) {
        if (srv === 'yastas') tipoRetiroWrapper.classList.remove('hidden');
        else tipoRetiroWrapper.classList.add('hidden');
      }

      // Bloquear/desbloquear charola según modo activo
      toggleCharolaInputs(currentModoRetiro === 'sugerido');

      // Leer Monto del Retiro
      const inputRet = document.getElementById('op-retiro-monto');
      const montoRet = parseFloat(inputRet.value) || 0;

      const resultadoWrapper = document.getElementById('op-retiro-resultado-wrapper');
      
      if (montoRet > 0) {
        resultadoWrapper.classList.remove('hidden');

        // CASO A: Modo Manual (Charola)
        if (currentModoRetiro === 'manual') {
          toggleCharolaInputs(false);
          currentSugerenciaRetiro = null;

          // Calcular total de la charola
          let sumCharola = 0;
          const inputs = document.querySelectorAll('.denom-input-field[id^="dash-"]');
          inputs.forEach(inp => {
            const denom = parseFloat(inp.getAttribute('data-denom'));
            const cant = parseInt(inp.value) || 0;
            sumCharola += denom * cant;
          });

          if (sumCharola < montoRet) {
            const falta = parseFloat((montoRet - sumCharola).toFixed(2));
            resultadoWrapper.innerHTML = `
              <div class="text-center py-4 bg-rose-50 border border-rose-200 rounded-2xl shadow-xs">
                <span class="text-[10px] font-black text-rose-500 uppercase tracking-wider block mb-1">Falta por capturar en charola</span>
                <span class="text-3xl font-black text-rose-600">${fmt.format(falta)}</span>
              </div>
            `;
            if (btn) {
              btn.disabled = true;
              btn.classList.add('opacity-50', 'cursor-not-allowed');
              btn.innerHTML = `<i data-lucide="alert-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Falta Efectivo (${fmt.format(falta)})`;
            }
          } else if (Math.abs(sumCharola - montoRet) < 0.01) {
            resultadoWrapper.innerHTML = `
              <div class="text-center py-4 bg-emerald-50 border border-emerald-200 rounded-2xl shadow-xs">
                <span class="text-[10px] font-black text-emerald-600 uppercase tracking-wider block mb-1">Efectivo Cuadrado Correctamente</span>
                <span class="text-3xl font-black text-emerald-600">${fmt.format(sumCharola)}</span>
              </div>
            `;
            if (btn) {
              btn.disabled = false;
              btn.classList.remove('opacity-50', 'cursor-not-allowed');
              btn.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Registrar Retiro de ${fmt.format(montoRet)}`;
            }
          } else {
            const cambioDevolver = parseFloat((sumCharola - montoRet).toFixed(2));
            
            // Sumar lo devuelto capturado
            let sumDevolucion = 0;
            const denomsList = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5];
            denomsList.forEach(d => {
              const cant = currentDevolucionRetiro[String(d)] || 0;
              sumDevolucion += d * cant;
            });
            sumDevolucion = parseFloat(sumDevolucion.toFixed(2));

            const devCuadrado = Math.abs(sumDevolucion - cambioDevolver) < 0.01;
            const diffDev = parseFloat((cambioDevolver - sumDevolucion).toFixed(2));

            let origenSelectorHtml = '';
            if (srv === 'caja') {
              const activeCharola = devolucionBovedaOrigen === 'charola'
                ? 'bg-indigo-600 text-white font-black shadow-md border-indigo-500 scale-[1.02]'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border-slate-700';
              
              const activeExterno = devolucionBovedaOrigen === 'externo'
                ? 'bg-emerald-600 text-white font-black shadow-md border-emerald-500 scale-[1.02]'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border-slate-700';
              
              origenSelectorHtml = `
                <div class="mt-2.5 p-2.5 bg-slate-900 dark:bg-slate-950 rounded-xl border border-slate-800 text-white shadow-md space-y-2">
                  <div class="flex items-center gap-1.5 text-slate-200">
                    <i data-lucide="help-circle" class="w-3.5 h-3.5 text-amber-400"></i>
                    <span class="text-[10px] font-black uppercase tracking-wider">¿De dónde salió el cambio que metiste a la Bóveda?</span>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button type="button" onclick="setDevolucionBovedaOrigen('charola')" class="py-2 px-2.5 rounded-lg border text-[10px] uppercase font-bold tracking-wide flex items-center justify-center gap-1.5 transition-all ${activeCharola}">
                      <i data-lucide="inbox" class="w-3.5 h-3.5"></i>
                      <span>De la Charola (Caja Chica)</span>
                    </button>
                    <button type="button" onclick="setDevolucionBovedaOrigen('externo')" class="py-2 px-2.5 rounded-lg border text-[10px] uppercase font-bold tracking-wide flex items-center justify-center gap-1.5 transition-all ${activeExterno}">
                      <i data-lucide="wallet" class="w-3.5 h-3.5"></i>
                      <span>Dinero Externo / Aparte</span>
                    </button>
                  </div>
                </div>
              `;
            }

            let devHtml = `
              <div class="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-3.5 space-y-2.5 shadow-xs">
                <div class="flex items-center justify-between border-b border-amber-200/60 dark:border-amber-800/60 pb-2">
                  <div>
                    <span class="text-[10px] font-black text-amber-700 dark:text-amber-300 uppercase tracking-wider block">Devolución de Cambio a ${srv === 'caja' ? 'Bóveda' : 'Caja'}</span>
                    <span class="text-[11px] font-semibold text-slate-500">Sacaste ${fmt.format(sumCharola)} para retirar ${fmt.format(montoRet)}. Ingresa ${fmt.format(cambioDevolver)} de regreso.</span>
                  </div>
                  <div class="text-right">
                    <span class="text-[9px] font-bold text-slate-400 block uppercase">Requerido</span>
                    <span class="text-base font-black text-amber-600 dark:text-amber-400">${fmt.format(cambioDevolver)}</span>
                  </div>
                </div>

                ${origenSelectorHtml}

                <div class="grid grid-cols-4 sm:grid-cols-6 gap-1.5 pt-0.5">
            `;

            denomsList.forEach(d => {
              const labelStr = d >= 1 ? `$${d}` : '50¢';
              const cant = currentDevolucionRetiro[String(d)] || 0;
              const activeBg = cant > 0 ? 'bg-amber-100 dark:bg-amber-900/50 border-amber-400 dark:border-amber-600' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700';
              devHtml += `
                <div class="flex flex-col items-center justify-between p-1.5 rounded-xl border ${activeBg} text-center shadow-xs">
                  <span class="text-[9px] font-black uppercase text-slate-700 dark:text-slate-200 mb-1">${labelStr}</span>
                  <input type="number"
                         min="0"
                         step="1"
                         data-denom="${d}"
                         value="${cant}"
                         onfocus="if(this.value==='0') this.value='';"
                         onblur="if(this.value.trim()==='') this.value='0'; setDevolucionRetiroInput('${d}', this.value);"
                         oninput="setDevolucionRetiroInput('${d}', this.value);"
                         class="w-full text-center bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-xs font-black py-1 text-slate-800 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none" />
                </div>
              `;
            });

            devHtml += `</div></div>`;

            if (devCuadrado) {
              devHtml += `
                <div class="text-center py-3 bg-emerald-50 border border-emerald-200 rounded-2xl shadow-xs">
                  <span class="text-[10px] font-black text-emerald-600 uppercase tracking-wider block mb-0.5">Efectivo Cuadrado Correctamente</span>
                  <span class="text-2xl font-black text-emerald-600">${fmt.format(montoRet)} Retiro Neto</span>
                </div>
              `;
              if (btn) {
                btn.disabled = false;
                btn.classList.remove('opacity-50', 'cursor-not-allowed');
                btn.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Registrar Retiro de ${fmt.format(montoRet)}`;
              }
            } else {
              const msgStatus = diffDev > 0 ? `Falta ingresar ${fmt.format(diffDev)} a la caja` : `Exceso de ${fmt.format(Math.abs(diffDev))} en devolución`;
              devHtml += `
                <div class="text-center py-3 bg-amber-100/70 border border-amber-300 rounded-2xl shadow-xs">
                  <span class="text-[10px] font-black text-amber-800 uppercase tracking-wider block mb-0.5">${msgStatus}</span>
                  <span class="text-lg font-black text-amber-700">Devuelto: ${fmt.format(sumDevolucion)} / ${fmt.format(cambioDevolver)}</span>
                </div>
              `;
              if (btn) {
                btn.disabled = true;
                btn.classList.add('opacity-50', 'cursor-not-allowed');
                btn.innerHTML = `<i data-lucide="alert-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Devolución Incompleta (${fmt.format(diffDev)})`;
              }
            }

            resultadoWrapper.innerHTML = devHtml;
          }
        }
        // CASO B: Modo Sugerido (Auto)
        else {
          toggleCharolaInputs(true);

          // Algoritmo de sugerencia de retiro (prioriza billetes altos: 1000, 500)
          const inventory = DB.get('inventory', {});
          
          const highDenoms = [1000, 500];
          const midDenoms = [200, 100, 50, 20];
          const coinDenoms = [10, 5, 2, 1, 0.5];

          const baseSafety = {
            1000: 1,
            500: 2,
            200: 3,
            100: 4,
            50: 6,
            20: 8,
            10: 15,
            5: 15,
            2: 15,
            1: 15,
            0.5: 10
          };

          // Ordenar dinámicamente cada grupo por cantidad en stock (descendente)
          highDenoms.sort((a, b) => (inventory[b] || 0) - (inventory[a] || 0));
          midDenoms.sort((a, b) => (inventory[b] || 0) - (inventory[a] || 0));
          // Monedas: de mayor a menor valor (no por cantidad), para no entregar puños de 50¢ cuando hay de $10.
          coinDenoms.sort((a, b) => b - a);

          // Retiro prioriza billetes altos primero
          const searchList = [
            ...highDenoms,
            ...midDenoms,
            ...coinDenoms
          ];

          let success = false;
          let suggested = {};
          const safetyFactors = [1.0, 0.6, 0.2, 0.0];

          for (let factor of safetyFactors) {
            success = tryMakeWithdrawalWithSafetyFactor(searchList, factor);
            if (success) break;
          }

          function tryMakeWithdrawalWithSafetyFactor(list, factor) {
            // Piezas que se pueden usar dejando la reserva mínima de cada denominación (según el factor).
            const disponibles = {};
            list.forEach(d => {
              const stock = inventory[d] || 0;
              disponibles[d] = Math.max(0, stock - Math.round((baseSafety[d] || 0) * factor));
            });
            const desglose = desglosarExacto(montoRet, list, disponibles);
            if (desglose) {
              suggested = desglose;
              return true;
            }
            return false;
          }

          if (success) {
            // Desglose exitoso
            currentSugerenciaRetiro = suggested;
            let badgesHTML = [];
            Object.keys(suggested).forEach(d => {
              const cant = suggested[d];
              const denom = parseFloat(d);
              const label = denom === 0.5 ? '50¢' : `$${denom}`;
              
              let colorClass = "";
              if (denom === 1000) colorClass = "bg-indigo-600 text-white";
              else if (denom === 500) colorClass = "bg-indigo-600 text-white";
              else if (denom === 200) colorClass = "bg-indigo-600 text-white";
              else if (denom === 100) colorClass = "bg-indigo-600 text-white";
              else if (denom === 50) colorClass = "bg-indigo-600 text-white";
              else if (denom === 20) colorClass = "bg-indigo-600 text-white";
              else colorClass = "bg-amber-500 text-slate-900"; // Monedas

              badgesHTML.push(`
                <div class="flex items-center gap-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl shadow-xs hover:border-indigo-400 transition">
                  <div class="w-14 text-center py-2 rounded-lg text-xs font-black ${colorClass} select-none shadow-xs">${label}</div>
                  <div class="flex flex-col min-w-0">
                    <span class="text-[8px] font-black text-slate-400 uppercase tracking-wider">Entregar</span>
                    <span class="text-sm font-black text-slate-800 dark:text-white">${cant} pzs</span>
                  </div>
                </div>
              `);
            });

            resultadoWrapper.innerHTML = `
              <div class="text-center py-4 bg-indigo-600 rounded-2xl shadow-sm border border-indigo-700 flex flex-col gap-0.5">
                <span class="text-[10px] font-black text-indigo-100 uppercase tracking-wider block">EFECTIVO TOTAL A ENTREGAR</span>
                <span class="text-3xl font-black text-white">${fmt.format(montoRet)}</span>
              </div>
              <div class="space-y-2 mt-3">
                <span class="text-[9px] font-black text-slate-500 uppercase tracking-wider block">Billetes y monedas a entregar (Sugerido):</span>
                <div id="op-retiro-sugerencia-piezas" class="grid grid-cols-2 gap-2">
                  ${badgesHTML.join('')}
                </div>
              </div>
            `;

            if (btn) {
              btn.disabled = false;
              btn.classList.remove('opacity-50', 'cursor-not-allowed');
              btn.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Registrar Retiro de ${fmt.format(montoRet)}`;
            }
          } else {
            // No alcanzan los fondos físicos
            currentSugerenciaRetiro = null;
            resultadoWrapper.innerHTML = `
              <div class="text-center py-4 bg-rose-600 rounded-2xl shadow-sm border border-rose-700 flex flex-col gap-0.5">
                <span class="text-[10px] font-black text-rose-100 uppercase tracking-wider block">FONDOS INSUFICIENTES EN CAJA</span>
                <span class="text-3xl font-black text-white">${fmt.format(montoRet)}</span>
              </div>
              <div class="col-span-2 text-xs text-rose-700 bg-rose-50 p-3 rounded-xl border border-rose-100 flex flex-col gap-1 shadow-xs mt-3">
                <span class="font-black flex items-center gap-1"><i data-lucide="alert-circle" class="w-4 h-4 text-rose-500"></i> No se puede completar el desglose</span>
                <span class="text-[10px] text-slate-600 font-medium">No cuentas con suficientes billetes o monedas físicas en caja para realizar el retiro de ${fmt.format(montoRet)}.</span>
              </div>
            `;
            if (btn) {
              btn.disabled = true;
              btn.classList.add('opacity-50', 'cursor-not-allowed');
              btn.innerHTML = `<i data-lucide="alert-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Fondos Insuficientes`;
            }
          }
        }
        lucide.createIcons();
      } else {
        // Caso: No se ha ingresado el monto de retiro (Obligatorio)
        resultadoWrapper.classList.remove('hidden');
        currentSugerenciaRetiro = null;

        resultadoWrapper.innerHTML = `
          <div class="col-span-2 text-center py-4 bg-indigo-50 border border-indigo-200 rounded-2xl text-indigo-800 font-bold text-xs shadow-sm">
            ⚠️ Por favor, ingrese el monto a retirar en el campo de arriba para iniciar.
          </div>
        `;

        if (btn) {
          btn.disabled = true;
          btn.classList.add('opacity-50', 'cursor-not-allowed');
          btn.innerHTML = `<i data-lucide="alert-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Ingrese Monto a Retirar`;
        }
        lucide.createIcons();
      }
    }

    let isCalculatingSugerido = false;

    function sugerirCambioEfectivo() {
      if (isCalculatingSugerido) return;
      isCalculatingSugerido = true;
      let totalEntrada = 0;
      const prefix = 'dash';
      const leftInputs = document.querySelectorAll(`.denom-input-field[id^="${prefix}-"]`);
      let maxReceivedDenom = 0;
      let receivedCount = 0;

      leftInputs.forEach(inp => {
        const denom = parseFloat(inp.getAttribute('data-denom'));
        const cant = parseInt(inp.value) || 0;
        if (cant > 0) {
          totalEntrada += denom * cant;
          receivedCount += cant;
          if (denom > maxReceivedDenom) maxReceivedDenom = denom;
        }
      });

      if (totalEntrada <= 0) {
        const piezasContainer = document.getElementById('cambio-salida-sugerido-piezas');
        const totalBanner = document.getElementById('cambio-salida-sugerido-total');
        if (totalBanner) totalBanner.innerText = "$0.00";
        if (piezasContainer) piezasContainer.innerHTML = "";
        
        const btnProcesar = document.getElementById('btn-procesar-operacion');
        if (btnProcesar) {
          btnProcesar.disabled = true;
          btnProcesar.classList.add('opacity-50', 'cursor-not-allowed');
          btnProcesar.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Registrar Cambio`;
        }
        isCalculatingSugerido = false;
        return;
      }

      const inventory = DB.get('inventory', {});
      
      let maxAllowedDenom = 1000;
      if (maxReceivedDenom > 0) {
        maxAllowedDenom = maxReceivedDenom - 0.01;
      }

      const denoms = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5];
      
      const suggested = {
        1000: 0, 500: 0, 200: 0, 100: 0, 50: 0, 20: 0,
        m10: 0, m5: 0, m2: 0, m1: 0, m05: 0
      };

      const baseSafety = {
        1000: 1,
        500: 2,
        200: 3,
        100: 4,
        50: 6,
        20: 8,
        10: 15,
        5: 15,
        2: 15,
        1: 15,
        0.5: 10
      };

      const searchList = denoms.filter(d => d <= maxAllowedDenom);
      
      let success = false;
      const safetyFactors = [1.0, 0.6, 0.2, 0.0];
      
      for (let factor of safetyFactors) {
        success = tryMakeChangeWithSafetyFactor(searchList, factor);
        if (success) break;
      }
      
      if (!success) {
        for (let factor of safetyFactors) {
          success = tryMakeChangeWithSafetyFactor(denoms, factor);
          if (success) break;
        }
      }

      if (success) {
        document.getElementById('cambio-out-1000').value = suggested[1000];
        document.getElementById('cambio-out-500').value = suggested[500];
        document.getElementById('cambio-out-200').value = suggested[200];
        document.getElementById('cambio-out-100').value = suggested[100];
        document.getElementById('cambio-out-50').value = suggested[50];
        document.getElementById('cambio-out-20').value = suggested[20];
        document.getElementById('cambio-out-m10').value = suggested['m10'];
        document.getElementById('cambio-out-m5').value = suggested['m5'];
        document.getElementById('cambio-out-m2').value = suggested['m2'];
        document.getElementById('cambio-out-m1').value = suggested['m1'];
        document.getElementById('cambio-out-m05').value = suggested['m05'];

        // Renderizado dinámico de la vista de tarjetas sugeridas
        const piezasContainer = document.getElementById('cambio-salida-sugerido-piezas');
        const totalBanner = document.getElementById('cambio-salida-sugerido-total');
        if (totalBanner) totalBanner.innerText = fmt.format(totalEntrada);

        if (piezasContainer) {
          const cardsHTML = [];
          const labelsMap = {
            1000: '$1000', 500: '$500', 200: '$200', 100: '$100', 50: '$50', 20: '$20',
            m10: '$10', m5: '$5', m2: '$2', m1: '$1', m05: '50¢'
          };
          const denomsOrder = [1000, 500, 200, 100, 50, 20, 'm10', 'm5', 'm2', 'm1', 'm05'];
          
          denomsOrder.forEach(key => {
            const count = suggested[key] || 0;
            if (count > 0) {
              const label = labelsMap[key];
              cardsHTML.push(`
                <div class="flex items-center gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 rounded-2xl shadow-xs">
                  <div class="w-14 text-center py-2 rounded-xl text-sm font-black bg-indigo-600 text-white select-none">${label}</div>
                  <div class="flex flex-col min-w-0">
                    <span class="text-[8px] font-black text-slate-400 uppercase tracking-wider">ENTREGAR</span>
                    <span class="text-sm font-black text-slate-800 dark:text-white">${count} pzs</span>
                  </div>
                </div>
              `);
            }
          });
          piezasContainer.innerHTML = cardsHTML.join('');
        }

        const btnProcesar = document.getElementById('btn-procesar-operacion');
        if (btnProcesar) {
          btnProcesar.disabled = false;
          btnProcesar.classList.remove('opacity-50', 'cursor-not-allowed');
          btnProcesar.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Registrar Cambio de ${fmt.format(totalEntrada)}`;
        }

        isCalculatingSugerido = false;
        lucide.createIcons();
      } else {
        const idsList = [
          'cambio-out-1000', 'cambio-out-500', 'cambio-out-200', 'cambio-out-100', 'cambio-out-50', 'cambio-out-20',
          'cambio-out-m10', 'cambio-out-m5', 'cambio-out-m2', 'cambio-out-m1', 'cambio-out-m05'
        ];
        idsList.forEach(id => {
          const inp = document.getElementById(id);
          if (inp) inp.value = 0;
        });
        
        const piezasContainer = document.getElementById('cambio-salida-sugerido-piezas');
        const totalBanner = document.getElementById('cambio-salida-sugerido-total');
        if (totalBanner) totalBanner.innerText = fmt.format(totalEntrada);
        if (piezasContainer) {
          piezasContainer.innerHTML = `
            <div class="col-span-2 p-4 text-center bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl text-rose-700 dark:text-rose-300 text-xs font-bold">
              ⚠️ No hay suficientes piezas en caja para sugerir un desglose exacto. Por favor, utilice el modo Manual.
            </div>
          `;
        }

        const btnProcesar = document.getElementById('btn-procesar-operacion');
        if (btnProcesar) {
          btnProcesar.disabled = true;
          btnProcesar.classList.add('opacity-50', 'cursor-not-allowed');
          btnProcesar.innerHTML = `<i data-lucide="alert-triangle" class="w-4.5 h-4.5 mr-1 inline"></i> Sin stock para sugerido (Use Manual)`;
        }

        isCalculatingSugerido = false;
        lucide.createIcons();
      }

      function tryMakeChangeWithSafetyFactor(list, factor) {
        // Reset suggested
        Object.keys(suggested).forEach(k => suggested[k] = 0);

        // Piezas que se pueden usar dejando la reserva mínima de cada denominación (según el factor).
        const disponibles = {};
        list.forEach(d => {
          disponibles[d] = Math.max(0, (inventory[d] || 0) - Math.round((baseSafety[d] || 0) * factor));
        });
        const desglose = desglosarExacto(totalEntrada, list, disponibles);
        if (!desglose) return false;

        const llaveMoneda = { 10: 'm10', 5: 'm5', 2: 'm2', 1: 'm1', 0.5: 'm05' };
        Object.keys(desglose).forEach(dStr => {
          const d = parseFloat(dStr);
          suggested[llaveMoneda[d] || d] = desglose[dStr];
        });
        return true;
      }
    }

    function setCambioSalidaModo(modo) {
      const valInput = document.getElementById('op-cambio-salida-modo-val');
      if (!valInput) return;
      valInput.value = modo;

      const btnSugerido = document.getElementById('btn-cambio-salida-sugerido');
      const btnManual = document.getElementById('btn-cambio-salida-manual');
      const panelSugerido = document.getElementById('panel-cambio-salida-sugerido');
      const panelManualGrid = document.getElementById('panel-cambio-salida-manual-grid');
      const panelComparador = document.getElementById('cambio-comparador-totales');
      const inputsOut = document.querySelectorAll('input[id^="cambio-out-"]');

      if (modo === 'sugerido') {
        if (btnSugerido) {
          btnSugerido.className = 'py-2 px-3 rounded-xl text-xs font-black transition-all shadow-md bg-orange-600 text-white border-2 border-orange-700';
        }
        if (btnManual) {
          btnManual.className = 'py-2 px-3 rounded-xl text-xs font-bold transition-all text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700';
        }

        if (panelSugerido) panelSugerido.classList.remove('hidden');
        if (panelManualGrid) panelManualGrid.classList.add('hidden');
        if (panelComparador) panelComparador.classList.add('hidden');

        inputsOut.forEach(inp => {
          inp.readOnly = true;
        });

        sugerirCambioEfectivo();
      } else {
        if (btnManual) {
          btnManual.className = 'py-2 px-3 rounded-xl text-xs font-black transition-all shadow-md bg-orange-600 text-white border-2 border-orange-700';
        }
        if (btnSugerido) {
          btnSugerido.className = 'py-2 px-3 rounded-xl text-xs font-bold transition-all text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700';
        }

        if (panelSugerido) panelSugerido.classList.add('hidden');
        if (panelManualGrid) panelManualGrid.classList.remove('hidden');
        if (panelComparador) panelComparador.classList.remove('hidden');

        inputsOut.forEach(inp => {
          inp.readOnly = false;
          inp.value = 0;
        });

        calcularCambioEfectivo();
      }
    }

    function toggleCalculadora() {
      const widget = document.getElementById('calc-widget');
      const isHidden = widget.classList.contains('hidden');
      if (isHidden) {
        widget.classList.remove('hidden');
        widget.style.left = '';
        widget.style.top = '';
        widget.style.bottom = '1.5rem';
        widget.style.right = '1.5rem';
        resetCalculadora();
        renderCalcHistoryList();
        lucide.createIcons(); // Asegura la correcta renderización de todos los iconos Lucide al mostrarse
      } else {
        widget.classList.add('hidden');
      }
    }

    function toggleCalcSize() {
      calcIsLarge = !calcIsLarge;
      const widget = document.getElementById('calc-widget');
      const body = widget.querySelector('.flex-row');
      const leftCol = body.querySelector('div:first-child');
      const sizeIcon = document.getElementById('calc-size-icon');
      const displayVal = document.getElementById('calc-display');
      const displayContainer = document.getElementById('calc-display-container');
      const btnContainer = leftCol.querySelector('.grid');
      
      if (calcIsLarge) {
        // Large layout
        widget.classList.replace('max-w-[580px]', 'max-w-[800px]');
        body.classList.replace('h-[460px]', 'h-[620px]');
        leftCol.classList.replace('w-[320px]', 'w-[460px]');
        displayVal.classList.replace('text-2xl', 'text-4xl');
        displayContainer.classList.replace('h-20', 'h-28');
        btnContainer.classList.replace('text-xs', 'text-lg');
        
        // Update icon to minimize
        sizeIcon.setAttribute('data-lucide', 'minimize-2');
      } else {
        // Standard layout
        widget.classList.replace('max-w-[800px]', 'max-w-[580px]');
        body.classList.replace('h-[620px]', 'h-[460px]');
        leftCol.classList.replace('w-[460px]', 'w-[320px]');
        displayVal.classList.replace('text-4xl', 'text-2xl');
        displayContainer.classList.replace('h-28', 'h-20');
        btnContainer.classList.replace('text-lg', 'text-xs');
        
        // Update icon to maximize
        sizeIcon.setAttribute('data-lucide', 'maximize-2');
      }
      lucide.createIcons();
    }

    function resetCalculadora() {
      calcInput = '0';
      calcPendingOp = null;
      calcVal1 = null;
      calcResetOnNextKey = false;
      updateCalcDisplay();
    }

    function updateCalcDisplay() {
      document.getElementById('calc-display').innerText = calcInput;
      
      let histText = '';
      if (calcVal1 !== null) {
        histText = calcVal1 + ' ' + (calcPendingOp || '');
      }
      document.getElementById('calc-history').innerText = histText;
    }

    function pressCalc(key) {
      if (key >= '0' && key <= '9') {
        if (calcInput === '0' || calcResetOnNextKey) {
          calcInput = key;
          calcResetOnNextKey = false;
        } else {
          calcInput += key;
        }
      } else if (key === '.') {
        if (calcResetOnNextKey) {
          calcInput = '0.';
          calcResetOnNextKey = false;
        } else if (!calcInput.includes('.')) {
          calcInput += '.';
        }
      } else if (key === '+/-') {
        if (calcInput !== '0') {
          if (calcInput.startsWith('-')) {
            calcInput = calcInput.slice(1);
          } else {
            calcInput = '-' + calcInput;
          }
        }
      } else if (key === 'C') {
        resetCalculadora();
      } else if (key === 'CE') {
        calcInput = '0';
      } else if (key === 'Backspace') {
        if (calcInput.length > 1) {
          calcInput = calcInput.slice(0, -1);
          if (calcInput === '-') calcInput = '0';
        } else {
          calcInput = '0';
        }
      } else if (['+', '-', '*', '/'].includes(key)) {
        if (calcVal1 === null) {
          calcVal1 = parseFloat(calcInput);
        } else if (calcPendingOp) {
          const res = runCalcOperation(calcVal1, parseFloat(calcInput), calcPendingOp);
          calcVal1 = res;
          calcInput = String(res);
        }
        calcPendingOp = key;
        calcResetOnNextKey = true;
      } else if (key === '=') {
        if (calcVal1 !== null && calcPendingOp) {
          const v2 = parseFloat(calcInput);
          const res = runCalcOperation(calcVal1, v2, calcPendingOp);
          
          const exprText = `${calcVal1} ${calcPendingOp} ${v2} =`;
          calcHistoryList.unshift({ expr: exprText, result: res });
          renderCalcHistoryList();

          calcInput = String(res);
          calcVal1 = null;
          calcPendingOp = null;
          calcResetOnNextKey = true;
        }
      }
      updateCalcDisplay();
    }

    function runCalcOperation(v1, v2, op) {
      switch(op) {
        case '+': return v1 + v2;
        case '-': return v1 - v2;
        case '*': return v1 * v2;
        case '/': return v2 !== 0 ? parseFloat((v1 / v2).toFixed(8)) : 'Error';
        default: return v2;
      }
    }

    function limpiarHistorialCalculadora() {
      calcHistoryList = [];
      renderCalcHistoryList();
      mostrarToast("Historial de operaciones limpio", "info");
    }

    function renderCalcHistoryList() {
      const container = document.getElementById('calc-history-list');
      container.innerHTML = '';

      if (calcHistoryList.length === 0) {
        container.innerHTML = `<div class="text-slate-600 text-center py-16 text-[10px] font-sans">Sin operaciones</div>`;
        return;
      }

      calcHistoryList.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = "p-2 bg-slate-950/30 hover:bg-slate-950/60 border border-slate-800/60 rounded-lg cursor-pointer transition text-slate-300 hover:text-white mb-1.5 text-right";
        div.innerHTML = `
          <div class="text-[9px] text-slate-500">${item.expr}</div>
          <div class="text-xs font-bold text-indigo-400 mt-0.5">${item.result}</div>
        `;
        div.onclick = () => {
          calcInput = String(item.result);
          calcVal1 = null;
          calcPendingOp = null;
          calcResetOnNextKey = true;
          updateCalcDisplay();
        };
        container.appendChild(div);
      });
      lucide.createIcons();
    }

    function initCalcDragging() {
      const widget = document.getElementById('calc-widget');
      const dragHandle = document.getElementById('calc-drag-handle');
      
      let isDragging = false;
      let startX = 0, startY = 0;
      let initialLeft = 0, initialTop = 0;

      dragHandle.addEventListener('mousedown', (e) => {
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        
        const rect = widget.getBoundingClientRect();
        initialLeft = rect.left;
        initialTop = rect.top;
        
        widget.style.position = 'fixed';
        widget.style.left = initialLeft + 'px';
        widget.style.top = initialTop + 'px';
        widget.style.bottom = 'auto';
        widget.style.right = 'auto';
        
        e.preventDefault();
      });

      document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        
        widget.style.left = (initialLeft + dx) + 'px';
        widget.style.top = (initialTop + dy) + 'px';
      });

      document.addEventListener('mouseup', () => {
        isDragging = false;
      });
      
      dragHandle.addEventListener('touchstart', (e) => {
        isDragging = true;
        const touch = e.touches[0];
        startX = touch.clientX;
        startY = touch.clientY;
        
        const rect = widget.getBoundingClientRect();
        initialLeft = rect.left;
        initialTop = rect.top;
        
        widget.style.position = 'fixed';
        widget.style.left = initialLeft + 'px';
        widget.style.top = initialTop + 'px';
        widget.style.bottom = 'auto';
        widget.style.right = 'auto';
      });
      
      document.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        const touch = e.touches[0];
        const dx = touch.clientX - startX;
        const dy = touch.clientY - startY;
        
        widget.style.left = (initialLeft + dx) + 'px';
        widget.style.top = (initialTop + dy) + 'px';
      });
      
      document.addEventListener('touchend', () => {
        isDragging = false;
      });
    }

    // === GESTIÓN DE USUARIOS (Solo Admin) ===
    function cargarDropdownOperadores() {
      const select = document.getElementById('apertura-operator');
      if (!select) return;
      
      const ops = getOperators();
      const currentVal = select.value;
      
      select.innerHTML = '<option value="" disabled selected>Seleccione Cajero</option>';
      Object.keys(ops).forEach(pin => {
        const opt = document.createElement('option');
        opt.value = pin;
        opt.innerText = `${ops[pin]} (${pin})`;
        select.appendChild(opt);
      });
      
      if (currentVal && ops[currentVal]) {
        select.value = currentVal;
      }
    }

    function solicitarAccesoAdmin() {
      abrirPINModal("PIN de Administración (3 dígitos)", (opName, pin) => {
        if (pin === ADMIN_SETTINGS_PIN) {
          document.getElementById('modal-usuarios').classList.remove('hidden');
          
          // Limpiar campos de configuración al abrir modal
          const inputClave = document.getElementById('nueva-contrasenia-global');
          const confirmClave = document.getElementById('confirmar-contrasenia-global');
          const inputPin = document.getElementById('nuevo-pin-admin');
          const confirmPin = document.getElementById('confirmar-pin-admin');
          
          if (inputClave) inputClave.value = '';
          if (confirmClave) confirmClave.value = '';
          if (inputPin) inputPin.value = '';
          if (confirmPin) confirmPin.value = '';
          
          renderizarListaUsuarios();
        } else {
          mostrarToast("Acceso denegado. Código de administración incorrecto.", "error");
        }
      });
    }

    function cerrarModalUsuarios() {
      document.getElementById('modal-usuarios').classList.add('hidden');
    }

    function renderizarListaUsuarios() {
      const container = document.getElementById('lista-usuarios');
      if (!container) return;
      
      const ops = getOperators();
      container.innerHTML = '';
      
      Object.keys(ops).forEach(pin => {
        const div = document.createElement('div');
        div.className = "flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-3";
        
        const deleteBtn = pin === ADMIN_PIN 
          ? '<span class="text-[10px] text-indigo-600 font-bold bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">Administrador</span>'
          : `<button onclick="eliminarUsuario('${pin}')" class="p-2 text-rose-500 hover:text-rose-750 bg-rose-50 hover:bg-rose-100 rounded-xl transition cursor-pointer" title="Eliminar Usuario"><i data-lucide="trash-2" class="w-4 h-4"></i></button>`;
          
        div.innerHTML = `
          <div class="flex items-center gap-2">
            <div class="w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600 font-bold text-xs">
              ${pin}
            </div>
            <span class="text-xs font-bold text-slate-800">${ops[pin]}</span>
          </div>
          <div>
            ${deleteBtn}
          </div>
        `;
        container.appendChild(div);
      });
      lucide.createIcons();
    }

    function agregarUsuario() {
      const nombreInput = document.getElementById('nuevo-usuario-nombre');
      const pinInput = document.getElementById('nuevo-usuario-pin');
      
      const nombre = nombreInput.value.trim();
      const pin = pinInput.value.trim();
      
      if (!nombre) {
        mostrarToast("Ingrese el nombre del usuario.", "error");
        return;
      }
      
      if (!pin || pin.length !== 2 || isNaN(pin)) {
        mostrarToast("El PIN debe ser exactamente de 2 dígitos numéricos.", "error");
        return;
      }
      
      const ops = getOperators();
      if (ops[pin]) {
        mostrarToast(`El PIN ${pin} ya está registrado para el usuario ${ops[pin]}.`, "error");
        return;
      }
      
      ops[pin] = nombre;
      saveOperators(ops);
      Operators = ops;
      
      cargarDropdownOperadores();
      renderizarListaUsuarios();
      
      nombreInput.value = '';
      pinInput.value = '';
      mostrarToast(`Usuario ${nombre} agregado con éxito.`, "success");
    }

    function eliminarUsuario(pin) {
      if (pin === ADMIN_PIN) {
        mostrarToast("No se puede eliminar al administrador principal.", "error");
        return;
      }
      
      const ops = getOperators();
      if (!ops[pin]) {
        mostrarToast("Usuario no encontrado.", "error");
        return;
      }
      
      const nombre = ops[pin];
      delete ops[pin];
      saveOperators(ops);
      Operators = ops;
      
      cargarDropdownOperadores();
      renderizarListaUsuarios();
      
      mostrarToast(`Usuario ${nombre} eliminado.`, "info");
    }

    function actualizarUltimosMovimientos() {
      const activeSrv = (document.getElementById('op-service') && document.getElementById('op-service').value) || 'yastas';
      const container = document.getElementById('dash-ultimos-movimientos-container');
      if (!container) return;

      const sessionLogs = DB.get('logs', []) || [];

      const filtered = sessionLogs.filter(log => {
        if (!log || !log.category) return false;
        const cat = log.category.toUpperCase();
        const target = activeSrv.toUpperCase();
        if (target === 'YASTAS') {
          return cat === 'YASTAS' || cat === 'RE-DEPÓSITO' || cat.startsWith('YASTAS_') || cat.endsWith('_YASTAS');
        }
        if (target === 'CAJA') {
          return cat === 'BOVEDA' || cat === 'CAJA' || cat.startsWith('AJUSTE_BOVEDA') || cat.startsWith('BORRADO_BOVEDA');
        }
        return cat === target || cat.startsWith(`${target}_`) || cat.endsWith(`_${target}`);
      });

      // Tomar los últimos 5 -- excepto Vales, que muestra todos los movimientos del día sin límite
      const recent = activeSrv === 'vales' ? filtered : filtered.slice(0, 5);

      const tituloMovs = document.getElementById('dash-ultimos-movimientos-titulo');
      if (tituloMovs) tituloMovs.innerText = activeSrv === 'vales' ? 'Vales del Día' : 'Últimos 5 Movimientos';

      if (recent.length === 0) {
        container.innerHTML = `
          <div class="text-[10px] text-slate-400 dark:text-slate-300 italic py-3 text-center bg-slate-50/50 dark:bg-slate-800/30 rounded-xl border border-slate-100 dark:border-slate-800">
            Sin movimientos registrados para este servicio
          </div>
        `;
        return;
      }

      container.innerHTML = '';
      recent.forEach(log => {
        if (!log) return;
        const row = document.createElement('div');
        row.className = 'flex items-center justify-between p-2 bg-slate-50/80 dark:bg-slate-800/50 border border-slate-100/50 dark:border-slate-800/50 rounded-xl hover:bg-slate-100/40 dark:hover:bg-slate-700/30 transition duration-150 gap-2';

        const isApertura = log.category === 'Apertura';
        const isCierre = log.category === 'Cierre';
        const isCambio = log.category === 'Cambio' || log.category === 'cambio';
        const isIngreso = (log.amount || 0) > 0 || isApertura;
        
        let typeBadge = '';
        if (isApertura) {
          typeBadge = `<span class="bg-blue-50 text-blue-700 border border-blue-100 text-[8px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider flex-shrink-0">APERTURA</span>`;
        } else if (isCierre) {
          typeBadge = `<span class="bg-slate-100 text-slate-700 border border-slate-200 text-[8px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider flex-shrink-0">CIERRE</span>`;
        } else if (isCambio) {
          typeBadge = `<span class="bg-orange-50 text-orange-700 border border-orange-100 text-[8px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider flex-shrink-0">CAMBIO</span>`;
        } else {
          typeBadge = isIngreso
            ? `<span class="bg-emerald-50 text-emerald-700 border border-emerald-100 text-[8px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider flex-shrink-0">INGRESO</span>`
            : `<span class="bg-rose-50 text-rose-700 border border-rose-100 text-[8px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider flex-shrink-0">EGRESO</span>`;
        }

        // Formatear el monto
        let amountText = fmt.format(Math.abs(log.amount || 0));
        let amountClass = 'text-slate-600 font-bold';
        if (!isApertura && !isCierre && !isCambio) {
          amountClass = isIngreso ? 'text-emerald-600 font-black' : 'text-rose-500 font-black';
          amountText = (isIngreso ? '+' : '-') + amountText;
        } else if (isCambio) {
          amountText = '🔄';
        }

        // Formatear Fecha y Hora (DD/MM/AA HH:MM:SS)
        let datePart = '';
        if (log.date && typeof log.date === 'string') {
          const parts = log.date.split('-');
          if (parts.length === 3) {
            datePart = `${parts[2]}/${parts[1]}/${parts[0].substring(2)}`; // DD/MM/AA
          }
        }
        const timePart = log.time && typeof log.time === 'string' ? log.time.split(' ')[0] : '';
        const fullDateTime = datePart ? `${datePart} ${timePart}` : timePart;

        const opName = log.operator || 'Sistema';

        row.innerHTML = `
          <div class="flex items-center gap-2 overflow-hidden min-w-0">
            <span class="text-[9px] text-slate-400 font-mono flex-shrink-0">${fullDateTime}</span>
            ${typeBadge}
            <span class="text-[10px] text-slate-500 font-semibold truncate" title="${log.details || ''}">
              ${log.details || ''}
            </span>
          </div>
          <div class="flex items-center gap-2 flex-shrink-0">
            <span class="text-[9px] text-slate-400 font-bold bg-slate-200/50 px-1.5 py-0.5 rounded">${opName}</span>
            <span class="${amountClass} text-[11px]">${amountText}</span>
          </div>
        `;

        container.appendChild(row);
      });
    }

    // === FUNCIONES ADICIONALES PARA EL CORTE DE CAJA Y REPORTES ===

    function calcularTotalCierre() {
      const denoms = [
        { id: '1000', val: 1000 },
        { id: '500', val: 500 },
        { id: '200', val: 200 },
        { id: '100', val: 100 },
        { id: '50', val: 50 },
        { id: '20', val: 20 },
        { id: '10', val: 10 },
        { id: '5', val: 5 },
        { id: '2', val: 2 },
        { id: '1', val: 1 },
        { id: '05', val: 0.5 }
      ];

      let totalContado = 0;
      let hasAnyPieceCounted = false;
      const countedInventory = {};

      // Obtener inventario esperado (cajón + bóveda combinados)
      const expectedInvCajon = DB.get('inventory', {});
      const expectedInvBoveda = DB.get('inventoryBoveda', {});

      denoms.forEach(d => {
        const input = document.getElementById(`cierre-pz-${d.id}`);
        const rawVal = input ? input.value.trim() : '';
        const pz = input ? parseInt(rawVal) || 0 : 0;
        if (rawVal !== '') hasAnyPieceCounted = true;
        countedInventory[d.id] = pz;
        if (d.id === '05') countedInventory['0.5'] = pz;
        totalContado += pz * d.val;

        // Calcular piezas esperadas (cajón + bóveda)
        const invKey = (d.id === '05' || d.id === '0.5') ? '0.5' : d.id;
        const espCajon = (expectedInvCajon[invKey] !== undefined) ? expectedInvCajon[invKey] : (expectedInvCajon[d.id] || 0);
        const espBoveda = (expectedInvBoveda[invKey] !== undefined) ? expectedInvBoveda[invKey] : (expectedInvBoveda[d.id] || 0);
        const esperadas = espCajon + espBoveda;
        const diff = pz - esperadas;

        // Actualizar columna Esperadas
        const espEl = document.getElementById(`cierre-cmp-${d.id}-esp`);
        if (espEl) espEl.innerText = String(esperadas);

        // Actualizar columna Diferencia con color
        const difEl = document.getElementById(`cierre-cmp-${d.id}-dif`);
        if (difEl) {
          if (diff === 0) {
            difEl.innerText = '0';
            difEl.className = 'text-xs font-black text-right font-mono text-emerald-500';
          } else if (diff > 0) {
            difEl.innerText = `+${diff}`;
            difEl.className = 'text-xs font-black text-right font-mono text-amber-500';
          } else {
            difEl.innerText = `${diff}`;
            difEl.className = 'text-xs font-black text-right font-mono text-rose-500';
          }
        }
      });

      // Obtener balances esperados
      const balances = DB.get('balances', {});
      const expectedCajon = balances.yastasEfectivo || 0;
      const expectedBoveda = balances.boveda || 0;
      const expectedTotal = expectedCajon + expectedBoveda;
      const diffTotal = totalContado - expectedTotal;

      const yastasTermVal = balances.yastasTerminal || 0;
      const yastasGetnetVal = balances.yastasGetnet || 0;
      const totalEfectivoConGetnet = totalContado + yastasGetnetVal;
      const totalDigital = yastasTermVal;
      const granTotal = expectedCajon + yastasGetnetVal + expectedBoveda + totalDigital;

      // Actualizar KPIs superiores
      const kpiEfectivoVal = document.getElementById('cierre-kpi-efectivo');
      if (kpiEfectivoVal) kpiEfectivoVal.innerText = fmt.format(totalEfectivoConGetnet);

      const kpiDiffVal = document.getElementById('cierre-kpi-efectivo-diff');
      if (kpiDiffVal) {
        if (diffTotal === 0) {
          kpiDiffVal.innerText = "Caja cuadrada";
          kpiDiffVal.className = "text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-1";
        } else if (diffTotal > 0) {
          kpiDiffVal.innerText = `Sobrante: +${fmt.format(diffTotal)}`;
          kpiDiffVal.className = "text-[10px] font-bold text-amber-600 dark:text-amber-400 mt-1";
        } else {
          kpiDiffVal.innerText = `Faltante: -${fmt.format(Math.abs(diffTotal))}`;
          kpiDiffVal.className = "text-[10px] font-bold text-rose-600 dark:text-rose-400 mt-1";
        }
      }

      const kpiEfectivoSub = document.getElementById('cierre-kpi-efectivo-sub');
      if (kpiEfectivoSub) {
        if (yastasGetnetVal > 0) {
          kpiEfectivoSub.innerText = `Billetes: ${fmt.format(totalContado)} · Getnet (Pend.): ${fmt.format(yastasGetnetVal)}`;
          kpiEfectivoSub.classList.remove('hidden');
        } else {
          kpiEfectivoSub.innerText = '';
          kpiEfectivoSub.classList.add('hidden');
        }
      }

      const kpiDigitalVal = document.getElementById('cierre-kpi-digital');
      if (kpiDigitalVal) kpiDigitalVal.innerText = fmt.format(totalDigital);

      const kpiDigitalSub = document.getElementById('cierre-kpi-digital-sub');
      if (kpiDigitalSub) {
        kpiDigitalSub.innerText = 'Terminal Yastás';
      }

      const kpiTotalVal = document.getElementById('cierre-kpi-total');
      if (kpiTotalVal) kpiTotalVal.innerText = fmt.format(granTotal);

      const kpiOperadorVal = document.getElementById('cierre-kpi-operador');
      if (kpiOperadorVal) kpiOperadorVal.innerText = activeOperator || 'Administrador';

      // Actualizar sección 2: Desglose Físico
      const resCajon = document.getElementById('cierre-resumen-cajon-val');
      if (resCajon) resCajon.innerText = fmt.format(expectedCajon);

      const resBoveda = document.getElementById('cierre-resumen-boveda-val');
      if (resBoveda) resBoveda.innerText = fmt.format(expectedBoveda);

      const resTotal = document.getElementById('cierre-resumen-total-val');
      if (resTotal) resTotal.innerText = fmt.format(expectedTotal);

      const resReal = document.getElementById('cierre-resumen-real-val');
      if (resReal) resReal.innerText = fmt.format(totalContado);

      const resGetnet = document.getElementById('cierre-resumen-getnet-val');
      if (resGetnet) resGetnet.innerText = fmt.format(yastasGetnetVal);

      const resDiff = document.getElementById('cierre-resumen-diff-val');
      if (resDiff) {
        if (diffTotal === 0) {
          resDiff.innerText = "Caja cuadrada";
          resDiff.className = "font-black text-emerald-600 dark:text-emerald-400 font-mono";
        } else if (diffTotal > 0) {
          resDiff.innerText = `Sobrante: +${fmt.format(diffTotal)}`;
          resDiff.className = "font-black text-amber-600 dark:text-amber-400 font-mono";
        } else {
          resDiff.innerText = `Faltante: -${fmt.format(Math.abs(diffTotal))}`;
          resDiff.className = "font-black text-rose-600 dark:text-rose-400 font-mono";
        }
      }

      // Actualizar sección 3: Bóveda
      const resBovedaRecoger = document.getElementById('cierre-boveda-recoger-val');
      if (resBovedaRecoger) resBovedaRecoger.innerText = fmt.format(expectedBoveda);

      // Actualizar sección 4: Gráfica Donut Live
      const donutTotalLabel = document.getElementById('cierre-donut-total-live');
      if (donutTotalLabel) donutTotalLabel.innerText = fmt.format(totalDigital);

      const segmentsContainer = document.getElementById('cierre-donut-segments-live');
      const legendsContainer = document.getElementById('cierre-donut-legends-live');

      if (segmentsContainer && legendsContainer) {
        segmentsContainer.innerHTML = '';
        legendsContainer.innerHTML = '';

        if (totalDigital === 0) {
          segmentsContainer.innerHTML = `
            <circle class="donut-segment" cx="21" cy="21" r="15.91549430918954" fill="transparent" stroke="#475569" stroke-width="4.5"></circle>
          `;
          legendsContainer.innerHTML = `
            <div class="flex items-center justify-between text-slate-400">
              <span>Sin saldos activos</span>
              <span>$0.00</span>
            </div>
          `;
        } else {
          const channels = [
            { name: 'Yastas', val: balances.yastasTerminal || 0, color: '#a855f7' },
            { name: 'Mercado Libre', val: balances.capitalTerminal || 0, color: '#eab308' },
            { name: 'T-Conecta', val: balances.tconecta || 0, color: '#06b6d4' },
            { name: 'Banamex', val: balances.banamex || 0, color: '#1e40af' }
          ];

          let accumulatedPercentage = 0;
          channels.forEach(ch => {
            const percentage = (ch.val / totalDigital) * 100;
            if (percentage > 0) {
              const dashArray = `${percentage} ${100 - percentage}`;
              const dashOffset = 100 - accumulatedPercentage + 25;
              
              const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
              circle.setAttribute("class", "donut-segment");
              circle.setAttribute("cx", "21");
              circle.setAttribute("cy", "21");
              circle.setAttribute("r", "15.91549430918954");
              circle.setAttribute("fill", "transparent");
              circle.setAttribute("stroke", ch.color);
              circle.setAttribute("stroke-width", "4.5");
              circle.setAttribute("stroke-dasharray", dashArray);
              circle.setAttribute("stroke-dashoffset", String(dashOffset));
              segmentsContainer.appendChild(circle);

              accumulatedPercentage += percentage;
            }

            // Legend con colores adaptativos a tema
            const pctText = percentage > 0 ? `${percentage.toFixed(0)}%` : '0%';
            const leg = document.createElement('div');
            leg.className = "flex items-center justify-between";
            leg.innerHTML = `
              <div class="flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-full" style="background-color: ${ch.color}"></span>
                <span class="text-slate-700 dark:text-slate-300 font-semibold">${ch.name}</span>
                <span class="text-[10px] text-slate-500 dark:text-slate-400 font-bold">(${pctText})</span>
              </div>
              <span class="text-slate-900 dark:text-white font-mono font-bold">${fmt.format(ch.val)}</span>
            `;
            legendsContainer.appendChild(leg);
          });
        }
      }

      // Actualizar bancos informativos
      const bbvaLive = document.getElementById('cierre-banco-bbva-live');
      if (bbvaLive) bbvaLive.innerText = fmt.format(balances.bbva || 0);

      const banorteLive = document.getElementById('cierre-banco-banorte-live');
      if (banorteLive) banorteLive.innerText = fmt.format(balances.banorte || 0);

      const banamexLive = document.getElementById('cierre-banco-banamex-live');
      if (banamexLive) banamexLive.innerText = fmt.format(balances.banamex || 0);

      // Calcular reconciliación T-Conecta / Banamex / Yastas
      let recEfectivo = 0;
      let recTarjeta = 0;
      let recRetiro = 0;

      const currentLogs = DB.get('logs', []) || [];
      currentLogs.forEach(log => {
        if (!log || !log.category) return;
        const cat = log.category.toUpperCase();
        if (cat === 'TCONECTA_RECARGA_EFECTIVO') recEfectivo += log.amount;
        else if (cat === 'TCONECTA_RECARGA_TARJETA') recTarjeta += log.amount;
        else if (cat === 'TCONECTA_RETIRO') recRetiro += Math.abs(log.amount);
      });

      const recEfectivoEl = document.getElementById('cierre-rec-efectivo-val');
      if (recEfectivoEl) recEfectivoEl.innerText = fmt.format(recEfectivo);

      const recTarjetaEl = document.getElementById('cierre-rec-tarjeta-val');
      if (recTarjetaEl) recTarjetaEl.innerText = fmt.format(recTarjeta);

      const recRetiroEl = document.getElementById('cierre-rec-retiro-val');
      if (recRetiroEl) recRetiroEl.innerText = fmt.format(recRetiro);

      // Calcular y refrescar la calculadora de suma rápida
      actualizarSumaRapidaCierre();

      // Actualizar estado del botón de Firma (Sección 6)
      const btnFirmar = document.getElementById('btn-firmar-cierre');

      if (btnFirmar) {
        if (!hasAnyPieceCounted) {
          btnFirmar.disabled = true;
          btnFirmar.className = "w-full bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-600 font-bold py-3.5 px-4 rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-not-allowed opacity-60";
        } else if (Math.abs(diffTotal) < 0.01) {
          btnFirmar.disabled = false;
          btnFirmar.className = "w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 px-4 rounded-xl text-xs transition shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-1.5 cursor-pointer";
        } else {
          // Diferencia != 0 (Faltante o Excedente) -> Color Naranja Vibrante
          btnFirmar.disabled = false;
          btnFirmar.className = "w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-3.5 px-4 rounded-xl text-xs transition shadow-lg shadow-amber-600/20 flex items-center justify-center gap-1.5 cursor-pointer";
        }
      }
      lucide.createIcons();
    }

    function firmarYCerrarTurno() {
      // Verificar si se han capturado piezas antes de abrir modal de PIN
      const denomsCheck = ['1000', '500', '200', '100', '50', '20', '10', '5', '2', '1', '05'];
      let hasPieces = false;
      denomsCheck.forEach(id => {
        const input = document.getElementById(`cierre-pz-${id}`);
        if (input && input.value.trim() !== '') hasPieces = true;
      });

      if (!hasPieces) {
        mostrarToast("Debe capturar el arqueo de piezas físicas (Sección 1) antes de cerrar turno.", "error");
        return;
      }
      abrirPINModal("Firmar Corte de Caja", async (opName) => {
        const denoms = ['1000', '500', '200', '100', '50', '20', '10', '5', '2', '1', '05'];
        const countedInventory = {};
        let totalContado = 0;
        
        denoms.forEach(id => {
          const input = document.getElementById(`cierre-pz-${id}`);
          const pz = input ? parseInt(input.value) || 0 : 0;
          countedInventory[id] = pz;
          const val = id === '05' ? 0.5 : parseInt(id);
          totalContado += pz * val;
        });

        const balances = DB.get('balances', {});
        const expectedCajon = balances.yastasEfectivo || 0;
        const expectedBoveda = balances.boveda || 0;
        const expectedTotal = expectedCajon + expectedBoveda;
        const diffTotal = totalContado - expectedTotal;

        // Calcular movimientos de Bóveda
        const logs = DB.get('logs', []);
        let bovedaIn = 0;
        let bovedaOut = 0;
        logs.forEach(l => {
          if (l.category === 'BOVEDA' || l.category === 'CAJA') {
            if (l.amount > 0) bovedaIn += l.amount;
            else bovedaOut += Math.abs(l.amount);
          }
        });

        // Generar JSON del reporte
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const dateKey = `${year}-${month}-${day}`;

        const pad = n => String(n).padStart(2, '0');
        const folioId = `CR-${year}${month}${day}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;

        const report = {
          folio: folioId,
          date: dateKey,
          time: now.toLocaleTimeString(),
          operator: opName,
          apertura_date: DB.get('state', {}).opened_date || dateKey,
          apertura_time: DB.get('state', {}).opened_time || '08:00:00',
          expectedCajon: expectedCajon,
          expectedBoveda: expectedBoveda,
          totalContado: totalContado,
          diffTotal: diffTotal,
          bovedaIn: bovedaIn,
          bovedaOut: bovedaOut,
          balances: JSON.parse(JSON.stringify(balances)),
          countedInventory: countedInventory,
          combinedExpectedInventory: obtenerExpectedCombinedInventory()
        };

        // Guardar reporte
        const reports = DB.get('cierre_reports', {});
        reports[dateKey] = report;
        await DB.set('cierre_reports', reports);

        // Guardar en la bitácora histórica de movimientos
        const currentInventory = DB.get('inventory', {});
        registrarMovimientoBitacora(opName, "Cierre", 0, `Turno cerrado y firmado [${folioId}]. Total Contado: ${fmt.format(totalContado)}. Diferencia: ${fmt.format(diffTotal)}`, currentInventory);

        // Guardar datos de pre-carga para la apertura matutina del día siguiente
        tempPrecargaData = {
          inventory: countedInventory,
          totalContado: totalContado,
          yastasTerminal: report.balances.yastasTerminal || 0,
          tconectaTerminal: report.balances.tconectaTerminal || report.balances.tconecta || 0,
          banamex: report.balances.banamex || 0
        };

        // Cierre directo y salida limpia (Modal Paso 2 suspendido por solicitud del usuario)
        await finalizarCierreNocturno(true);
      });
    }

    // === VISOR DE REPORTES HISTÓRICOS DE CIERRE ===
    let viendoHistoricoCierre = false;

    async function alCambiarFechaFiltro() {
      const filtroFecha = document.getElementById('filtro-fecha');
      if (!filtroFecha) return;
      const selectedDate = filtroFecha.value;
      if (!selectedDate) return;

      // Obtener el día de hoy en formato YYYY-MM-DD
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const todayStr = `${year}-${month}-${day}`;

      let reports = DB.get('cierre_reports', {});
      let report = reports[selectedDate];

      if (!report && supabaseClient) {
        try {
          const { data: reportData } = await supabaseClient.from('cierre_reports').select('*').eq('date_str', selectedDate).maybeSingle();
          if (reportData && reportData.report_json) {
            report = reportData.report_json;
            reports[selectedDate] = report;
            DB.set('cierre_reports', reports);
          }
        } catch (e) {
          console.warn("No se pudo obtener el reporte histórico desde Supabase:", e);
        }
      }

      cargarBitacora();

      const mainView = document.getElementById('dash-main-view');
      const bitacoraView = document.getElementById('dash-bitacora-view');
      const cierreView = document.getElementById('dash-cierre-view');

      if (report) {
        // Mostrar visor del reporte de cierre histórico
        viendoHistoricoCierre = true;
        mostrarReporteCierreHistorico(report);
        
        // Conservar la vista actual donde está parado el usuario.
        // Solo forzar la vista de cierre si no estaba en tablero ni en bitácora.
        const wasMainView = mainView && !mainView.classList.contains('hidden');
        const wasBitacoraView = bitacoraView && !bitacoraView.classList.contains('hidden');
        
        if (!wasMainView && !wasBitacoraView) {
          if (mainView) mainView.classList.add('hidden');
          if (bitacoraView) bitacoraView.classList.add('hidden');
          if (cierreView) cierreView.classList.remove('hidden');
        }
      } else {
        // Si no hay reporte histórico, regresar a la subvista activa de hoy
        viendoHistoricoCierre = false;
        restaurarCierreModoInteractivo();

        const wasCierreView = cierreView && !cierreView.classList.contains('hidden');
        if (wasCierreView) {
          if (cierreView) cierreView.classList.add('hidden');
          if (sessionActive) {
            // Restaurar tablero o bitácora según corresponda
            const btnBitacora = document.getElementById('btn-abrir-bitacora');
            const lookingAtBitacora = btnBitacora && btnBitacora.getAttribute('onclick').includes('tablero');
            if (lookingAtBitacora) {
              if (bitacoraView) bitacoraView.classList.remove('hidden');
            } else {
              if (mainView) mainView.classList.remove('hidden');
            }
          } else {
            refrescarPantallas();
          }
        }
      }
    }

    function mostrarReporteCierreHistorico(report) {
      // 1. Mostrar banner y ocultar botones interactivos de firma/cancelación
      const banner = document.getElementById('cierre-historico-banner');
      const infoText = document.getElementById('cierre-historico-info');
      if (banner) banner.classList.remove('hidden');
      if (infoText) {
        infoText.innerHTML = `Este reporte fue firmado digitalmente el <b>${report.date}</b> a las <b>${report.time}</b> por el operador <b>${report.operator}</b>.`;
      }

      const btnCancelar = document.getElementById('btn-cancelar-cierre');
      if (btnCancelar) btnCancelar.classList.add('hidden');

      const btnFirmar = document.querySelector('button[onclick="firmarYCerrarTurno()"]');
      if (btnFirmar) btnFirmar.classList.add('hidden');

      // Cambiar encabezados
      const headerTitle = document.getElementById('cierre-header-titulo');
      const headerSub = document.getElementById('cierre-header-subtitulo');
      if (headerTitle) headerTitle.innerText = `Reporte de Cierre Histórico (${report.date})`;
      if (headerSub) headerSub.innerText = "Detalle general de balances, piezas de arqueo y saldos registrados.";

      // 2. Rellenar KPIs del reporte histórico
      const denoms = ['1000', '500', '200', '100', '50', '20', '10', '5', '2', '1', '05'];
      const totalContado = report.totalContado || 0;
      const expectedTotal = (report.expectedCajon || 0) + (report.expectedBoveda || 0);
      const diffTotal = report.diffTotal || 0;

      const balances = report.balances || {};
      const yastasTermVal = balances.yastasTerminal || 0;
      const yastasGetnetVal = balances.yastasGetnet || 0;
      const totalEfectivoConGetnet = totalContado + yastasGetnetVal;
      const totalDigital = yastasTermVal;
      const granTotal = (report.expectedCajon || 0) + yastasGetnetVal + (report.expectedBoveda || 0) + totalDigital;

      const kpiEfectivoVal = document.getElementById('cierre-kpi-efectivo');
      if (kpiEfectivoVal) kpiEfectivoVal.innerText = fmt.format(totalEfectivoConGetnet);

      const kpiDiffVal = document.getElementById('cierre-kpi-efectivo-diff');
      if (kpiDiffVal) {
        if (diffTotal === 0) {
          kpiDiffVal.innerText = "Caja cuadrada";
          kpiDiffVal.className = "text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-1";
        } else if (diffTotal > 0) {
          kpiDiffVal.innerText = `Sobrante: +${fmt.format(diffTotal)}`;
          kpiDiffVal.className = "text-[10px] font-bold text-amber-600 dark:text-amber-400 mt-1";
        } else {
          kpiDiffVal.innerText = `Faltante: -${fmt.format(Math.abs(diffTotal))}`;
          kpiDiffVal.className = "text-[10px] font-bold text-rose-600 dark:text-rose-400 mt-1";
        }
      }

      const kpiEfectivoSub = document.getElementById('cierre-kpi-efectivo-sub');
      if (kpiEfectivoSub) {
        if (yastasGetnetVal > 0) {
          kpiEfectivoSub.innerText = `Billetes: ${fmt.format(totalContado)} · Getnet (Pend.): ${fmt.format(yastasGetnetVal)}`;
          kpiEfectivoSub.classList.remove('hidden');
        } else {
          kpiEfectivoSub.innerText = '';
          kpiEfectivoSub.classList.add('hidden');
        }
      }

      const kpiDigitalVal = document.getElementById('cierre-kpi-digital');
      if (kpiDigitalVal) kpiDigitalVal.innerText = fmt.format(totalDigital);

      const kpiDigitalSub = document.getElementById('cierre-kpi-digital-sub');
      if (kpiDigitalSub) {
        kpiDigitalSub.innerText = 'Terminal Yastás';
      }

      const kpiTotalVal = document.getElementById('cierre-kpi-total');
      if (kpiTotalVal) kpiTotalVal.innerText = fmt.format(granTotal);

      const kpiOperadorVal = document.getElementById('cierre-kpi-operador');
      if (kpiOperadorVal) kpiOperadorVal.innerText = report.operator || 'Desconocido';

      // 3. Rellenar Tabla Comparadora de Piezas (Bloqueada)
      const countedInventory = report.countedInventory || {};
      const expectedInv = report.combinedExpectedInventory || {};

      denoms.forEach(id => {
        const input = document.getElementById(`cierre-pz-${id}`);
        const cntKey = (id === '05' || id === '0.5') ? '0.5' : id;
        const cnt = (countedInventory[id] !== undefined) ? countedInventory[id] : (countedInventory[cntKey] || 0);
        if (input) {
          input.value = cnt;
          input.disabled = true;
          input.classList.add('bg-slate-100/60', 'dark:bg-slate-900/60', 'cursor-not-allowed');
        }

        const espKey = (id === '05' || id === '0.5') ? '0.5' : id;
        const esp = (expectedInv[id] !== undefined) ? expectedInv[id] : (expectedInv[espKey] || 0);
        const espEl = document.getElementById(`cierre-cmp-${id}-esp`);
        if (espEl) espEl.innerText = String(esp);

        const diff = cnt - esp;
        const difEl = document.getElementById(`cierre-cmp-${id}-dif`);
        if (difEl) {
          if (diff === 0) {
            difEl.innerText = '0';
            difEl.className = 'text-xs font-black text-right font-mono text-emerald-500';
          } else if (diff > 0) {
            difEl.innerText = `+${diff}`;
            difEl.className = 'text-xs font-black text-right font-mono text-amber-500';
          } else {
            difEl.innerText = `${diff}`;
            difEl.className = 'text-xs font-black text-right font-mono text-rose-500';
          }
        }
      });

      // 4. Totales de Efectivo Físico
      const resCajon = document.getElementById('cierre-resumen-cajon-val');
      if (resCajon) resCajon.innerText = fmt.format(report.expectedCajon || 0);

      const resBoveda = document.getElementById('cierre-resumen-boveda-val');
      if (resBoveda) resBoveda.innerText = fmt.format(report.expectedBoveda || 0);

      const resTotal = document.getElementById('cierre-resumen-total-val');
      if (resTotal) resTotal.innerText = fmt.format(expectedTotal);

      const resReal = document.getElementById('cierre-resumen-real-val');
      if (resReal) resReal.innerText = fmt.format(totalContado);

      const resGetnet = document.getElementById('cierre-resumen-getnet-val');
      if (resGetnet) resGetnet.innerText = fmt.format(yastasGetnetVal);

      const resDiff = document.getElementById('cierre-resumen-diff-val');
      if (resDiff) {
        if (diffTotal === 0) {
          resDiff.innerText = "Caja cuadrada";
          resDiff.className = "font-black text-emerald-600 dark:text-emerald-400 font-mono";
        } else if (diffTotal > 0) {
          resDiff.innerText = `Sobrante: +${fmt.format(diffTotal)}`;
          resDiff.className = "font-black text-amber-600 dark:text-amber-400 font-mono";
        } else {
          resDiff.innerText = `Faltante: -${fmt.format(Math.abs(diffTotal))}`;
          resDiff.className = "font-black text-rose-600 dark:text-rose-400 font-mono";
        }
      }

      // 5. Gráfica Donut Live
      const donutTotalLabel = document.getElementById('cierre-donut-total-live');
      if (donutTotalLabel) donutTotalLabel.innerText = fmt.format(totalDigital);

      const segmentsContainer = document.getElementById('cierre-donut-segments-live');
      const legendsContainer = document.getElementById('cierre-donut-legends-live');

      if (segmentsContainer && legendsContainer) {
        segmentsContainer.innerHTML = '';
        legendsContainer.innerHTML = '';

        if (totalDigital === 0) {
          segmentsContainer.innerHTML = `
            <circle class="donut-segment" cx="21" cy="21" r="15.91549430918954" fill="transparent" stroke="#475569" stroke-width="4.5"></circle>
          `;
          legendsContainer.innerHTML = `
            <div class="flex items-center justify-between text-slate-400">
              <span>Sin saldos activos</span>
              <span>$0.00</span>
            </div>
          `;
        } else {
          const channels = [
            { name: 'Yastas', val: balances.yastasTerminal || 0, color: '#a855f7' },
            { name: 'Mercado Libre', val: balances.capitalTerminal || 0, color: '#eab308' },
            { name: 'T-Conecta', val: balances.tconecta || 0, color: '#06b6d4' },
            { name: 'Banamex', val: balances.banamex || 0, color: '#1e40af' }
          ];

          let accumulatedPercentage = 0;
          channels.forEach(ch => {
            const percentage = (ch.val / totalDigital) * 100;
            if (percentage > 0) {
              const dashArray = `${percentage} ${100 - percentage}`;
              const dashOffset = 100 - accumulatedPercentage + 25;
              
              const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
              circle.setAttribute("class", "donut-segment");
              circle.setAttribute("cx", "21");
              circle.setAttribute("cy", "21");
              circle.setAttribute("r", "15.91549430918954");
              circle.setAttribute("fill", "transparent");
              circle.setAttribute("stroke", ch.color);
              circle.setAttribute("stroke-width", "4.5");
              circle.setAttribute("stroke-dasharray", dashArray);
              circle.setAttribute("stroke-dashoffset", String(dashOffset));
              segmentsContainer.appendChild(circle);

              accumulatedPercentage += percentage;
            }

            const pctText = percentage > 0 ? `${percentage.toFixed(0)}%` : '0%';
            const leg = document.createElement('div');
            leg.className = "flex items-center justify-between";
            leg.innerHTML = `
              <div class="flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-full" style="background-color: ${ch.color}"></span>
                <span class="text-slate-700 dark:text-slate-300 font-semibold">${ch.name}</span>
                <span class="text-[10px] text-slate-500 dark:text-slate-400 font-bold">(${pctText})</span>
              </div>
              <span class="text-slate-900 dark:text-white font-mono font-bold">${fmt.format(ch.val)}</span>
            `;
            legendsContainer.appendChild(leg);
          });
        }
      }

      // 6. Depósitos Bancarios Informativos Históricos
      const bbvaLive = document.getElementById('cierre-banco-bbva-live');
      if (bbvaLive) bbvaLive.innerText = fmt.format(balances.bbva || 0);

      const banorteLive = document.getElementById('cierre-banco-banorte-live');
      if (banorteLive) banorteLive.innerText = fmt.format(balances.banorte || 0);

      const banamexLive = document.getElementById('cierre-banco-banamex-live');
      if (banamexLive) banamexLive.innerText = fmt.format(balances.banamex || 0);

      lucide.createIcons();
    }

    function restaurarCierreModoInteractivo() {
      const banner = document.getElementById('cierre-historico-banner');
      if (banner) banner.classList.add('hidden');

      const btnCancelar = document.getElementById('btn-cancelar-cierre');
      if (btnCancelar) btnCancelar.classList.remove('hidden');

      const btnFirmar = document.querySelector('button[onclick="firmarYCerrarTurno()"]');
      if (btnFirmar) btnFirmar.classList.remove('hidden');

      // Restaurar encabezados
      const headerTitle = document.getElementById('cierre-header-titulo');
      const headerSub = document.getElementById('cierre-header-subtitulo');
      if (headerTitle) headerTitle.innerText = "Corte de Caja de Turno Activo";
      if (headerSub) headerSub.innerText = "Capture el conteo de efectivo y verifique los balances antes de firmar.";

      // Habilitar de nuevo inputs y quitar estilos
      const denoms = ['1000', '500', '200', '100', '50', '20', '10', '5', '2', '1', '05'];
      denoms.forEach(id => {
        const input = document.getElementById(`cierre-pz-${id}`);
        if (input) {
          input.disabled = false;
          input.classList.remove('bg-slate-100/60', 'dark:bg-slate-900/60', 'cursor-not-allowed');
        }
      });
    }

    function regresarAlTurnoActivoDespuesDeVerHistorico() {
      const filtroFecha = document.getElementById('filtro-fecha');
      if (!filtroFecha) return;

      const state = DB.get('state', {});
      let targetDate = '';
      if (sessionActive && state.apertura_date) {
        targetDate = state.apertura_date;
      } else {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        targetDate = `${year}-${month}-${day}`;
      }

      filtroFecha.value = targetDate;
      
      // Forzar salida del modo histórico de cierre y restaurar pantallas
      viendoHistoricoCierre = false;
      restaurarCierreModoInteractivo();

      const cierreView = document.getElementById('dash-cierre-view');
      if (cierreView) cierreView.classList.add('hidden');

      if (sessionActive) {
        mostrarSubvista('bitacora');
        mostrarToast("Visualizando el turno activo", "info");
      } else {
        refrescarPantallas();
        mostrarToast("Turno activo cerrado. Visualizando inicio de turno.", "info");
      }
      
      cargarBitacora();
    }

    function obtenerExpectedCombinedInventory() {
      const denoms = ['1000', '500', '200', '100', '50', '20', '10', '5', '2', '1', '05'];
      const expectedInventory = DB.get('inventory', {});
      const expectedBovedaInventory = DB.get('inventoryBoveda', {});
      const combined = {};
      denoms.forEach(d => {
        const invKey = (d === '05' || d === '0.5') ? '0.5' : d;
        const cajonPz = (expectedInventory[invKey] !== undefined) ? expectedInventory[invKey] : (expectedInventory[d] || 0);
        const bovedaPz = (expectedBovedaInventory[invKey] !== undefined) ? expectedBovedaInventory[invKey] : (expectedBovedaInventory[d] || 0);
        const totalPz = cajonPz + bovedaPz;
        combined[d] = totalPz;
        combined[invKey] = totalPz;
      });
      return combined;
    }

    function renderizarReporteVisual(fecha) {
      const reports = DB.get('cierre_reports', {});
      const report = reports[fecha];

      const noReportMsg = document.getElementById('corte-no-report-msg');
      const dashboard = document.getElementById('corte-report-dashboard');

      if (!report) {
        if (noReportMsg) noReportMsg.classList.remove('hidden');
        if (dashboard) dashboard.classList.add('hidden');
        return;
      }

      if (noReportMsg) noReportMsg.classList.add('hidden');
      if (dashboard) {
        dashboard.classList.remove('hidden');
        lucide.createIcons();
      }

      // Rango de Horarios de Apertura y Cierre
      const openTimeEl = document.getElementById('corte-report-apertura-time');
      const closeTimeEl = document.getElementById('corte-report-cierre-time');
      if (openTimeEl) {
        openTimeEl.innerText = report.apertura_date 
          ? `${report.apertura_date} a las ${report.apertura_time}`
          : report.apertura_time || '--:--:--';
      }
      if (closeTimeEl) {
        closeTimeEl.innerText = `${report.date} a las ${report.time}`;
      }

      // KPIs
      const yastasTermVal = report.balances.yastasTerminal || 0;
      const yastasGetnetVal = report.balances.yastasGetnet || 0;
      const totalEfectivoConGetnet = (report.totalContado || 0) + yastasGetnetVal;
      document.getElementById('kpi-corte-efectivo').innerText = fmt.format(totalEfectivoConGetnet);
      
      const diffEl = document.getElementById('kpi-corte-efectivo-diff');
      if (diffEl) {
        if (report.diffTotal === 0) {
          diffEl.innerText = "Caja cuadrada";
          diffEl.className = "text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-1";
        } else if (report.diffTotal > 0) {
          diffEl.innerText = `Sobrante: +${fmt.format(report.diffTotal)}`;
          diffEl.className = "text-[10px] font-bold text-amber-600 dark:text-amber-400 mt-1";
        } else {
          diffEl.innerText = `Faltante: -${fmt.format(Math.abs(report.diffTotal))}`;
          diffEl.className = "text-[10px] font-bold text-rose-600 dark:text-rose-400 mt-1";
        }
      }

      const kpiCorteEfecSub = document.getElementById('kpi-corte-efectivo-sub');
      if (kpiCorteEfecSub) {
        if (yastasGetnetVal > 0) {
          kpiCorteEfecSub.innerText = `Billetes: ${fmt.format(report.totalContado || 0)} · Getnet (Pend.): ${fmt.format(yastasGetnetVal)}`;
          kpiCorteEfecSub.classList.remove('hidden');
        } else {
          kpiCorteEfecSub.innerText = '';
          kpiCorteEfecSub.classList.add('hidden');
        }
      }

      const totalDigital = yastasTermVal + (report.balances.capitalTerminal || 0) + (report.balances.tconecta || 0) + (report.balances.banamex || 0);
      document.getElementById('kpi-corte-digital').innerText = fmt.format(totalDigital);

      const kpiCorteDigSub = document.getElementById('kpi-corte-digital-sub');
      if (kpiCorteDigSub) {
        kpiCorteDigSub.innerText = 'Terminal Yastás + Canales';
      }
      
      const totalGlobal = report.expectedCajon + yastasGetnetVal + (report.expectedBoveda || 0) + totalDigital;
      document.getElementById('kpi-corte-total').innerText = fmt.format(totalGlobal);
      
      document.getElementById('kpi-corte-firma').innerText = report.operator || 'Miguel Angel';

      // Comparativa de Piezas
      const denoms = [
        { id: '1000', val: 1000 },
        { id: '500', val: 500 },
        { id: '200', val: 200 },
        { id: '100', val: 100 },
        { id: '50', val: 50 },
        { id: '20', val: 20 },
        { id: '10', val: 10 },
        { id: '5', val: 5 },
        { id: '2', val: 2 },
        { id: '1', val: 1 },
        { id: '05', val: 0.5 }
      ];

      const tbody = document.getElementById('corte-comparativa-tbody');
      if (tbody) {
        tbody.innerHTML = '';
        denoms.forEach(d => {
          const exp = report.combinedExpectedInventory[d.id] || 0;
          const cnt = report.countedInventory[d.id] || 0;
          const diff = cnt - exp;
          
          const tr = document.createElement('tr');
          tr.className = "border-b border-slate-200 dark:border-slate-700/30 text-slate-700 dark:text-slate-300";

          let diffClass = 'text-slate-500 dark:text-slate-400';
          let diffText = '0';
          if (diff > 0) {
            diffClass = 'text-emerald-600 dark:text-emerald-400';
            diffText = `+${diff}`;
          } else if (diff < 0) {
            diffClass = 'text-rose-600 dark:text-rose-400';
            diffText = `${diff}`;
          }

          tr.innerHTML = `
            <td class="py-1.5 font-bold text-slate-800 dark:text-white">${d.val >= 1 ? `$${d.val}` : `${d.val * 100}¢`}</td>
            <td class="py-1.5 text-center text-slate-500 dark:text-slate-400">${exp} pz</td>
            <td class="py-1.5 text-center text-slate-700 dark:text-slate-200">${cnt} pz</td>
            <td class="py-1.5 text-center ${diffClass}">${diffText}</td>
          `;
          tbody.appendChild(tr);
        });
      }

      // Sección 2: Desglose Físico Identificado
      document.getElementById('corte-resumen-cajon-esperado').innerText = fmt.format(report.expectedCajon);
      document.getElementById('corte-resumen-boveda-esperado').innerText = fmt.format(report.expectedBoveda);
      const expectedTotal = report.expectedCajon + report.expectedBoveda;
      document.getElementById('corte-resumen-total-esperado').innerText = fmt.format(expectedTotal);
      document.getElementById('corte-resumen-total-contado').innerText = fmt.format(report.totalContado);
      const corteGetnetEl = document.getElementById('corte-resumen-getnet-val');
      if (corteGetnetEl) corteGetnetEl.innerText = fmt.format(yastasGetnetVal);
      
      const diffRes = document.getElementById('corte-resumen-diferencia');
      if (diffRes) {
        if (report.diffTotal === 0) {
          diffRes.innerText = "Caja cuadrada";
          diffRes.className = "font-black text-emerald-600 dark:text-emerald-400 font-mono";
        } else if (report.diffTotal > 0) {
          diffRes.innerText = `Sobrante: +${fmt.format(report.diffTotal)}`;
          diffRes.className = "font-black text-amber-600 dark:text-amber-400 font-mono";
        } else {
          diffRes.innerText = `Faltante: -${fmt.format(Math.abs(report.diffTotal))}`;
          diffRes.className = "font-black text-rose-600 dark:text-rose-400 font-mono";
        }
      }

      // Sección 3: Bóveda
      document.getElementById('corte-boveda-in').innerText = fmt.format(report.bovedaIn || 0);
      document.getElementById('corte-boveda-out').innerText = fmt.format(report.bovedaOut || 0);
      document.getElementById('corte-boveda-recoger').innerText = fmt.format(report.expectedBoveda);

      // Sección 4: Gráfica Donut y Leyendas
      const yastas = report.balances.yastasTerminal || 0;
      const meli = report.balances.capitalTerminal || 0;
      const tconecta = report.balances.tconecta || 0;
      const banamex = report.balances.banamex || 0;
      const totalSaldos = yastas + meli + tconecta + banamex;

      document.getElementById('corte-donut-total-label').innerText = fmt.format(totalSaldos);

      const segmentsContainer = document.getElementById('corte-donut-segments');
      const legendsContainer = document.getElementById('corte-donut-legends');

      if (segmentsContainer && legendsContainer) {
        segmentsContainer.innerHTML = '';
        legendsContainer.innerHTML = '';

        if (totalSaldos === 0) {
          // Si todo está en cero, dibujar anillo gris
          segmentsContainer.innerHTML = `
            <circle class="donut-segment" cx="21" cy="21" r="15.91549430918954" fill="transparent" stroke="#475569" stroke-width="4.5"></circle>
          `;
          legendsContainer.innerHTML = `
            <div class="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span>Sin saldos activos</span>
              <span>$0.00</span>
            </div>
          `;
        } else {
          const channels = [
            { name: 'Yastas', val: yastas, color: '#a855f7', stroke: '#a855f7' },
            { name: 'Mercado Libre', val: meli, color: '#eab308', stroke: '#eab308' },
            { name: 'T-Conecta', val: tconecta, color: '#06b6d4', stroke: '#06b6d4' },
            { name: 'Banamex', val: banamex, color: '#1e40af', stroke: '#1e40af' }
          ];

          let accumulatedPercentage = 0;
          channels.forEach(ch => {
            const percentage = (ch.val / totalSaldos) * 100;
            if (percentage > 0) {
              const dashArray = `${percentage} ${100 - percentage}`;
              const dashOffset = 100 - accumulatedPercentage + 25; // Iniciar arriba (12 en punto)
              
              const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
              circle.setAttribute("class", "donut-segment");
              circle.setAttribute("cx", "21");
              circle.setAttribute("cy", "21");
              circle.setAttribute("r", "15.91549430918954");
              circle.setAttribute("fill", "transparent");
              circle.setAttribute("stroke", ch.color);
              circle.setAttribute("stroke-width", "4.5");
              circle.setAttribute("stroke-dasharray", dashArray);
              circle.setAttribute("stroke-dashoffset", String(dashOffset));
              segmentsContainer.appendChild(circle);

              accumulatedPercentage += percentage;
            }

            // Legend
            const pctText = percentage > 0 ? `${percentage.toFixed(0)}%` : '0%';
            const leg = document.createElement('div');
            leg.className = "flex items-center justify-between";
            leg.innerHTML = `
              <div class="flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-full" style="background-color: ${ch.color}"></span>
                <span class="text-slate-700 dark:text-slate-300 font-semibold">${ch.name}</span>
                <span class="text-[10px] text-slate-500 font-bold">(${pctText})</span>
              </div>
              <span class="text-slate-800 dark:text-white font-mono font-bold">${fmt.format(ch.val)}</span>
            `;
            legendsContainer.appendChild(leg);
          });
        }
      }

      // Sección 6: Control de Bancos
      document.getElementById('corte-banco-bbva').innerText = fmt.format(report.balances.bbva || 0);
      document.getElementById('corte-banco-banorte').innerText = fmt.format(report.balances.banorte || 0);
      document.getElementById('corte-banco-banamex').innerText = fmt.format(report.balances.banamex || 0);
    }

    function cancelarCierreTurno() {
      mostrarSubvista('tablero');
    }

    function calcularBovedaOperacion() {
      const srv = document.getElementById('op-service').value;
      if (!sessionActive || srv !== 'caja') {
        const wrapper = document.getElementById('op-boveda-helper-wrapper');
        if (wrapper) wrapper.classList.add('hidden');
        return;
      }

      const inputMonto = document.getElementById('op-monto-boveda');
      const targetMonto = inputMonto ? parseFloat(inputMonto.value) || 0 : 0;
      const wrapper = document.getElementById('op-boveda-helper-wrapper');
      if (!wrapper) return;

      if (targetMonto <= 0) {
        wrapper.classList.add('hidden');
        return;
      }

      wrapper.classList.remove('hidden');

      // Calcular sumCharola (suma de la charola)
      let sumCharola = 0;
      const inputs = document.querySelectorAll('.denom-input-field[id^="dash-"]');
      inputs.forEach(inp => {
        const denom = parseFloat(inp.getAttribute('data-denom'));
        const cant = parseInt(inp.value) || 0;
        sumCharola += denom * cant;
      });

      const btn = document.getElementById('btn-procesar-operacion');

      if (sumCharola < targetMonto) {
        const falta = parseFloat((targetMonto - sumCharola).toFixed(2));
        wrapper.innerHTML = `
          <div class="text-center py-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 rounded-xl shadow-xs">
            <span class="text-[9px] font-black text-rose-500 dark:text-rose-450 uppercase tracking-wider block mb-0.5">Falta por ingresar en charola</span>
            <span class="text-xl font-black text-rose-600 dark:text-rose-400">${fmt.format(falta)}</span>
          </div>
        `;
        if (btn) {
          btn.disabled = true;
          btn.classList.add('opacity-50', 'cursor-not-allowed');
          btn.innerHTML = `<i data-lucide="alert-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Falta Efectivo (${fmt.format(falta)})`;
          lucide.createIcons();
        }
      } else if (sumCharola > targetMonto) {
        const sobra = parseFloat((sumCharola - targetMonto).toFixed(2));
        wrapper.innerHTML = `
          <div class="text-center py-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl shadow-xs">
            <span class="text-[9px] font-black text-amber-600 dark:text-amber-500 uppercase tracking-wider block mb-0.5">Sobra en charola (Excede)</span>
            <span class="text-xl font-black text-amber-600 dark:text-amber-400">${fmt.format(sobra)}</span>
          </div>
        `;
        if (btn) {
          btn.disabled = true;
          btn.classList.add('opacity-50', 'cursor-not-allowed');
          btn.innerHTML = `<i data-lucide="alert-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Sobra Efectivo (${fmt.format(sobra)})`;
          lucide.createIcons();
        }
      } else {
        wrapper.innerHTML = `
          <div class="text-center py-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl shadow-xs">
            <span class="text-[9px] font-black text-emerald-600 dark:text-emerald-450 uppercase tracking-wider block mb-0.5">Monto Cuadrado Exacto</span>
            <span class="text-xl font-black text-emerald-600 dark:text-emerald-400">${fmt.format(sumCharola)}</span>
          </div>
        `;
        if (btn) {
          btn.disabled = false;
          btn.classList.remove('opacity-50', 'cursor-not-allowed');
          btn.innerHTML = `<i data-lucide="check-circle" class="w-4.5 h-4.5 mr-1 inline"></i> Autorizar Bóveda`;
          lucide.createIcons();
        }
      }
    }

    let sumaRapidaSeleccionados = [];

    function actualizarSumaRapidaCierre() {
      const container = document.getElementById('cierre-suma-rapida-list');
      if (!container) return;

      const balances = DB.get('balances', {});
      const expectedBoveda = balances.boveda || 0;
      
      let totalContado = 0;
      const denoms = [
        { id: '1000', val: 1000 },
        { id: '500', val: 500 },
        { id: '200', val: 200 },
        { id: '100', val: 100 },
        { id: '50', val: 50 },
        { id: '20', val: 20 },
        { id: '10', val: 10 },
        { id: '5', val: 5 },
        { id: '2', val: 2 },
        { id: '1', val: 1 },
        { id: '05', val: 0.5 }
      ];
      denoms.forEach(d => {
        const input = document.getElementById(`cierre-pz-${d.id}`);
        const pz = input ? parseInt(input.value) || 0 : 0;
        totalContado += pz * d.val;
      });

      const itemsSuma = [
        { key: 'caja', name: 'Efectivo Contado (Caja)', val: totalContado },
        { key: 'boveda', name: 'Efectivo Bóveda (Esperado)', val: expectedBoveda },
        { key: 'yastas', name: 'Yastas Terminal', val: balances.yastasTerminal || 0 },
        { key: 'getnet', name: 'Getnet (Pendiente)', val: balances.yastasGetnet || 0 },
        { key: 'meli', name: 'Mercado Libre (Terminal)', val: balances.capitalTerminal || 0 },
        { key: 'tconecta', name: 'T-Conecta (Efectivo)', val: balances.tconecta || 0 },
        { key: 'bbva', name: 'BBVA (Fondeo)', val: balances.bbva || 0 },
        { key: 'banorte', name: 'Cuenta Banorte', val: balances.banorte || 0 },
        { key: 'banamex', name: 'Cuenta Banamex', val: balances.banamex || 0 }
      ];

      let totalAcumulado = 0;
      let html = '';

      itemsSuma.forEach(item => {
        const isActive = sumaRapidaSeleccionados.includes(item.key);
        if (isActive) {
          totalAcumulado += item.val;
        }

        html += `
          <div onclick="toggleSumaRapidaItem('${item.key}')" class="flex justify-between items-center p-2.5 rounded-xl border transition duration-150 cursor-pointer select-none ${
            isActive 
              ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-800' 
              : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-850'
          }">
            <div class="flex items-center gap-2 text-xs">
              <div class="w-5 h-5 rounded-md flex items-center justify-center ${
                isActive 
                  ? 'bg-indigo-650 text-white' 
                  : 'bg-slate-150 dark:bg-slate-800 text-slate-450 dark:text-slate-500'
              }">
                <i data-lucide="${isActive ? 'check' : 'plus'}" class="w-3.5 h-3.5"></i>
              </div>
              <span class="font-extrabold ${isActive ? 'text-indigo-950 dark:text-indigo-300' : 'text-slate-700 dark:text-slate-300'}">${item.name}</span>
            </div>
            <span class="font-black font-mono text-xs ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-450'}">${fmt.format(item.val)}</span>
          </div>
        `;
      });

      container.innerHTML = html;
      document.getElementById('cierre-suma-rapida-total').innerText = fmt.format(totalAcumulado);
      lucide.createIcons();
    }

    function toggleSumaRapidaItem(key) {
      const index = sumaRapidaSeleccionados.indexOf(key);
      if (index > -1) {
        sumaRapidaSeleccionados.splice(index, 1);
      } else {
        sumaRapidaSeleccionados.push(key);
      }
      actualizarSumaRapidaCierre();
    }

    // === MÉTODOS DE SEGURIDAD GLOBAL ===
    function toggleGlobalPasswordVisibility() {
      const passwordInput = document.getElementById('global-lock-password');
      const toggleIcon = document.getElementById('global-password-toggle-icon');
      if (!passwordInput || !toggleIcon) return;
      
      if (passwordInput.type === "password") {
        passwordInput.type = "text";
        toggleIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-eye-off"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.52 13.52 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';
      } else {
        passwordInput.type = "password";
        toggleIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-eye"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
      }
    }

    async function desbloquearPlataforma() {
      const passwordInput = document.getElementById('global-lock-password');
      if (!passwordInput) return;
      const pass = passwordInput.value.trim();
      if (!pass) {
        mostrarToast("Por favor escriba la contraseña.", "warning");
        return;
      }
      
      const errorDiv = document.getElementById('global-lock-error');
      if (errorDiv) errorDiv.classList.add('hidden');

      const storedMasterPass = localStorage.getItem('caja_global_master_pass') || "1234";

      if (pass === "1234" || pass === storedMasterPass) {
        sessionStorage.setItem('caja_app_unlocked', 'true');
        if (dbInitPromise) {
          try { await dbInitPromise; } catch (e) {}
        }
        document.getElementById('pantalla-bloqueo-global').classList.add('hidden');
        document.getElementById('app-wrapper').classList.remove('hidden');
        inicializarSistemaDespuesDeDesbloqueo();
        mostrarToast("Sistema desbloqueado correctamente.", "success");
      } else {
        if (errorDiv) errorDiv.classList.remove('hidden');
        passwordInput.value = '';
        passwordInput.focus();
      }
    }

    function guardarNuevaContraseniaGlobal() {
      const input = document.getElementById('nueva-contrasenia-global');
      const confirmInput = document.getElementById('confirmar-contrasenia-global');
      if (!input || !confirmInput) return;
      
      const newPass = input.value.trim();
      const confirmPass = confirmInput.value.trim();
      
      if (!newPass) {
        mostrarToast("Escriba la nueva contraseña.", "warning");
        return;
      }
      
      if (newPass !== confirmPass) {
        mostrarToast("Las contraseñas no coinciden. Intente de nuevo.", "error");
        return;
      }
      
      localStorage.setItem('caja_global_master_pass', newPass);
      mostrarToast("Contraseña global de desbloqueo actualizada.", "success");
      input.value = '';
      confirmInput.value = '';
      cerrarModalUsuarios();
    }

    function guardarNuevoPINAdmin() {
      const input = document.getElementById('nuevo-pin-admin');
      const confirmInput = document.getElementById('confirmar-pin-admin');
      if (!input || !confirmInput) return;
      
      const newPin = input.value.trim();
      const confirmPin = confirmInput.value.trim();
      
      if (!newPin) {
        mostrarToast("Escriba el nuevo PIN.", "warning");
        return;
      }
      
      if (newPin.length !== 3 || isNaN(newPin)) {
        mostrarToast("El PIN de administración debe ser exactamente de 3 números.", "error");
        return;
      }
      
      if (newPin !== confirmPin) {
        mostrarToast("Los PINs no coinciden. Intente de nuevo.", "error");
        return;
      }
      
      localStorage.setItem('caja_admin_settings_pin', newPin);
      ADMIN_SETTINGS_PIN = newPin;
      
      mostrarToast("PIN de administración actualizado con éxito.", "success");
      input.value = '';
      confirmInput.value = '';
      cerrarModalUsuarios();
    }

    // === GATEKEEPER Y CONTROL DE TURNOS (REFACTORIZACIÓN LA CENTRAL) ===
    function evaluarGatekeeper() {
      bloquearInterfazGatekeeper(!sessionActive);
      return false;
    }

    function bloquearInterfazGatekeeper(bloquear) {
      const btnHeaderCalc = document.getElementById('btn-header-calc');
      const btnHeaderIva = document.getElementById('btn-header-iva');
      const btnHeaderUsers = document.getElementById('btn-header-users');
      const btnHeaderBitacora = document.getElementById('btn-abrir-bitacora');

      const cards = [
        document.getElementById('card-yastas'),
        document.getElementById('card-banorte'),
        document.getElementById('card-meli'),
        document.getElementById('card-bbva'),
        document.getElementById('card-tconecta'),
        document.getElementById('card-capital'),
        document.getElementById('card-vales')
      ];

      if (bloquear) {
        if (btnHeaderCalc) btnHeaderCalc.classList.add('opacity-40', 'pointer-events-none');
        if (btnHeaderIva) btnHeaderIva.classList.add('opacity-40', 'pointer-events-none');
        if (btnHeaderUsers) btnHeaderUsers.classList.add('opacity-40', 'pointer-events-none');
        if (btnHeaderBitacora) btnHeaderBitacora.classList.add('opacity-40', 'pointer-events-none');
        cards.forEach(card => {
          if (card) card.classList.add('opacity-40', 'pointer-events-none');
        });
      } else {
        if (btnHeaderCalc) btnHeaderCalc.classList.remove('opacity-40', 'pointer-events-none');
        if (btnHeaderIva) btnHeaderIva.classList.remove('opacity-40', 'pointer-events-none');
        if (btnHeaderUsers) btnHeaderUsers.classList.remove('opacity-40', 'pointer-events-none');
        if (btnHeaderBitacora) btnHeaderBitacora.classList.remove('opacity-40', 'pointer-events-none');
        cards.forEach(card => {
          if (card) card.classList.remove('opacity-40', 'pointer-events-none');
        });
      }
    }

    // === CIERRE NOCTURNO EN 2 PASOS ===
    let tempPrecargaData = null;

    function solicitarPreCargaNocturna() {
      if (typeof mostrarSubvista === 'function') mostrarSubvista('tablero');
      const modal = document.getElementById('modal-precarga-nocturna');
      if (modal) {
        modal.classList.remove('hidden');
        if (window.lucide) lucide.createIcons();
      }
    }

    async function finalizarCierreNocturno(guardarPrecarga) {
      const modal = document.getElementById('modal-precarga-nocturna');
      if (modal) modal.classList.add('hidden');

      // Rehidratación asíncrona obligatoria de saldos persistentes desde Supabase previo al cierre
      if (supabaseClient) {
        try {
          const { data: balData } = await supabaseClient.from('caja_balances').select('*').eq('id', 'main').maybeSingle();
          if (balData) {
            const remoteData = balData.data || {};
            const currentBal = DB.get('balances', {});
            const updatedBal = {
              ...currentBal,
              ...remoteData,
              banorte: remoteData.banorte !== undefined ? remoteData.banorte : (parseFloat(balData.banorte) || 0),
              meli: remoteData.meli !== undefined ? remoteData.meli : (parseFloat(balData.meli) || 0),
              meliBase: remoteData.meliBase !== undefined ? remoteData.meliBase : (parseFloat(balData.meli_base) || 0),
              tconectaTerminal: remoteData.tconectaTerminal !== undefined ? remoteData.tconectaTerminal : (parseFloat(balData.tconecta_terminal) || 0),
              banamex: remoteData.banamex !== undefined ? remoteData.banamex : (parseFloat(balData.banamex) || 0)
            };
            dbCache['balances'] = updatedBal;
            localStorage.setItem('lc5_balances', JSON.stringify(updatedBal));
            fijarBalancesNube(balancesDesdeFila(balData), balData.updated_at);
          }
        } catch (e) {
          console.warn("[finalizarCierreNocturno] Error al rehidratar desde Supabase previo a cierre:", e);
        }
      }

      const balances = DB.get('balances', {});

      // RESETEAR SALDOS Y FLUJOS DIARIOS (BBVA, T-CONECTA FLUJO DIARIO, TRANSFERENCIA, CAPITAL, YASTAS, VALES)
      balances.yastasTerminal = 0;
      balances.yastasEfectivo = 0;
      balances.tconecta = 0;
      balances.transferencia = 0;
      balances.bbva = 0;
      balances.capital = 0;
      balances.capitalTerminal = 0;
      balances.capitalEfectivo = 0;
      balances.boveda = 0;
      balances.vales = 0;
      balances.yastasGetnet = 0;
      balances.meliGananciaDia = 0;

      // SALDOS PERSISTENTES — Protección explícita: NO se deben borrar jamás
      // banorte: total acumulado se hereda como inicial del siguiente turno
      // meli: terminal y fondo base se conservan para cuadrar
      // tconectaTerminal y banamex: saldos de plataforma persistentes
      console.log('[Cierre Nocturno] Saldos persistentes preservados:', {
        banorte: balances.banorte,
        meli: balances.meli,
        meliBase: balances.meliBase,
        tconectaTerminal: balances.tconectaTerminal,
        banamex: balances.banamex
      });

      const state = DB.get('state', {});
      state.session_active = false;
      state.operator = null;
      state.opened_date = null;
      state.precarga_completada = false;
      state.precarga_data = null;

      // Actualizar estado local inmediatamente para respuesta instantánea en UI
      sessionActive = false;
      activeOperator = null;
      DB.set('state', state);

      refrescarPantallas();
      if (typeof evaluarGatekeeper === 'function') evaluarGatekeeper();
      if (typeof mostrarVista === 'function') mostrarVista('apertura');
      mostrarToast(guardarPrecarga ? "Corte de caja firmado. Fondo base precargado con éxito." : "Corte de caja firmado y sesión cerrada exitosamente.", "success");

      // Sincronización en segundo plano a Supabase
      marcarPiezasAbsolutas('inventory');
      marcarPiezasAbsolutas('inventoryBoveda');
      await DB.set('inventory', {});
      await DB.set('inventoryBoveda', {});
      await DB.set('balances', balances);
      DB.set('logs', []);

      if (typeof syncToSupabase === 'function') {
        await syncToSupabase('inventory', {});
        await syncToSupabase('inventoryBoveda', {});
        await syncToSupabase('balances', balances);
        await syncToSupabase('state', state);
      }
      tempPrecargaData = null;
    }

    // === ARQUEO CIEGO ===
    function abrirModalArqueoCiego() {
      if (!sessionActive) return;
      const container = document.getElementById('arqueo-ciego-inputs-container');
      if (!container) return;
      container.innerHTML = '';

      const listDenoms = [...Denominations.billetes, ...Denominations.monedas];
      listDenoms.forEach(d => {
        const denomLabel = d === 0.5 ? '50¢' : `$${d}`;
        const div = document.createElement('div');
        div.className = "bg-slate-50 dark:bg-slate-800 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col justify-center items-center space-y-1";
        div.innerHTML = `
          <span class="text-xs font-black text-slate-700 dark:text-slate-200">${denomLabel}</span>
          <input type="number" min="0" placeholder="0" data-denom="${d}" class="input-arqueo-ciego w-full text-center bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl py-1.5 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-amber-500">
        `;
        container.appendChild(div);
      });

      document.getElementById('modal-arqueo-ciego').classList.remove('hidden');
    }

    function cerrarModalArqueoCiego() {
      const modal = document.getElementById('modal-arqueo-ciego');
      if (modal) modal.classList.add('hidden');
    }

    function confirmarArqueoCiego() {
      const inputs = document.querySelectorAll('.input-arqueo-ciego');
      let totalDeclarado = 0;
      const recPiezas = {};

      inputs.forEach(inp => {
        const d = parseFloat(inp.getAttribute('data-denom'));
        const count = parseInt(inp.value, 10) || 0;
        recPiezas[d] = count;
        totalDeclarado += d * count;
      });

      const actualInv = DB.get('inventory', {});
      let totalTeorico = 0;
      for (let k in actualInv) {
        totalTeorico += parseFloat(k) * (parseInt(actualInv[k]) || 0);
      }

      const diff = totalDeclarado - totalTeorico;
      cerrarModalArqueoCiego();

      registrarMovimientoBitacora(
        "Admin",
        "AJUSTE_ARQUEO_CIEGO",
        diff,
        `Arqueo Ciego ejecutado por ${activeOperator || 'Operador'}. Declarado: ${fmt.format(totalDeclarado)} vs Teórico: ${fmt.format(totalTeorico)} (Diferencia: ${fmt.format(diff)})`,
        recPiezas
      );

      mostrarToast(`Declaración Ciega registrada. Total: ${fmt.format(totalDeclarado)} (Diferencia: ${fmt.format(diff)})`, diff === 0 ? "success" : "info");
    }

    // === FILTRADO POR CORRESPONSALÍAS ===
    function filtrarPorCorresponsalia(corresponsalia) {
      const selectCuenta = document.getElementById('filtro-cuenta');
      if (selectCuenta) {
        selectCuenta.value = corresponsalia;
      }
      
      const btns = document.querySelectorAll('.tab-corresponsalia-btn');
      btns.forEach(b => {
        if (b.getAttribute('data-target') === corresponsalia) {
          b.className = "tab-corresponsalia-btn px-3 py-1.5 rounded-xl text-xs font-bold transition bg-indigo-600 text-white cursor-pointer";
        } else {
          b.className = "tab-corresponsalia-btn px-3 py-1.5 rounded-xl text-xs font-bold transition bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 cursor-pointer";
        }
      });

      cargarBitacora();
    }

    // === ENCUADRE YASTÁS (conciliación diaria contra el Reporte de Movimientos del portal) ===
    // Diseño y motor validados en yastas-extension/docs/encuadre_*.html. Documentación:
    // .agents/PLAN_YASTAS_ENCUADRE.md · .agents/INSTRUCCIONES_CLAUDE_ENCUADRE.md
    // Reglas de negocio decididas con el usuario (2026-09-12):
    //   - La terminal Yastás SIEMPRE se mueve por "Monto Total" del portal; la caja le carga lo que
    //     pagó/recibió el cliente. La diferencia (comisión de recargas, vales/ODP) es GANANCIA.
    //   - NUNCA se estima con porcentajes: solo el valor exacto de cada fila del reporte.
    //   - Un solo AJUSTE_DE_SALDO por día a yastasTerminal, incremental si se ejecuta más de una vez.
    //   - La bitácora es inmutable: nunca se edita un log existente.
    const ENC_TOL_ABS = 5, ENC_TOL_PCT = 0.005, ENC_VENTANA_MIN = 15, ENC_VENTANA_ERR = 120;
    const ENC_RE_RECARGA = /RECARGA|TELCEL|MOVISTAR|AT&T|UNEFON|BAIT|VIRGIN|TIEMPO AIRE/i;
    const ENC_MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const encState = { fecha: null, portalFilas: [], caja: [], otrosCaja: [], pares: [], internos: [], filtro: 'all', busqueda: '', filtroCajero: '', acumulado: 0, sumGan: 0, desglose: {} };

    function encHoy() {
      const n = new Date();
      return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
    }
    function encSeg(hhmmss) { const [h, m, s] = String(hhmmss || '0:0:0').split(':').map(Number); return (h || 0) * 3600 + (m || 0) * 60 + (s || 0); }
    function encFechaHoraLocal(log) {
      // caja_logs guarda timestamp en UTC; el portal reporta hora local. Se convierte aquí.
      const d = log.timestamp ? new Date(log.timestamp) : null;
      if (d && !isNaN(d.getTime())) {
        const p = (x) => String(x).padStart(2, '0');
        return { fecha: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, hora: `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}` };
      }
      return { fecha: log.date || '', hora: log.time || '00:00:00' };
    }
    function encMontoDeDetalle(details) {
      const m = String(details || '').match(/Monto:\s*\$?\s*([\d,]+(?:\.\d+)?)/i);
      return m ? parseFloat(m[1].replace(/,/g, '')) : 0;
    }
    function encEsc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

    // ---------- Normalización: portal ----------
    function encOpsPortal(filas) {
      const ops = [], internos = [];
      filas.forEach((f, i) => {
        const tipoMov = (f.tipoMovimiento || '').toUpperCase();
        const esRecarga = tipoMov === 'RECARGA DE TIEMPO AIRE' || ENC_RE_RECARGA.test((f.servicio || '') + ' ' + (f.descripcion || ''));
        const esCliente = (tipoMov === 'OPERACIONES FINANCIERAS' || esRecarga) && /^CASH-(IN|OUT)$/.test(f.operacion || '');
        if (!esCliente) { internos.push({ ...f, why: tipoMov === 'ABONO A INVERSION' ? 'Abono a inversión (propio)' : `Fondeo interno · ${f.tipoCuenta || ''}` }); return; }
        if ((f.status || '').toUpperCase() !== 'APROBADA') { internos.push({ ...f, why: `Operación ${f.status} — el portal la rechazó, no movió dinero` }); return; }
        if (!f.montoTotal && !f.montoOperacion) { internos.push({ ...f, why: `${f.descripcion} — sin dinero de por medio` }); return; }
        const tipo = esRecarga ? 'RECARGA' : (f.operacion === 'CASH-IN' ? 'DEPÓSITO' : 'RETIRO');
        // Recargas: el cliente paga "Monto Operación"; "Monto Total" es lo neto que descuenta la terminal.
        const montoCliente = esRecarga ? f.montoOperacion : f.montoTotal;
        ops.push({ id: 'p' + (f.idOperacion || i), fuente: 'portal', hora: f.hora, t: encSeg(f.hora), tipo, montoTotal: montoCliente, montoOperacion: f.montoOperacion, montoTerminal: f.montoTotal, operacion: f.operacion, comision: f.comision || 0, descripcion: f.descripcion, servicio: f.servicio, status: f.status, idOperacion: f.idOperacion });
      });
      return { ops, internos };
    }

    // ---------- Normalización: caja ----------
    function encOpsCaja(logs) {
      const ops = [];
      logs.forEach((l) => {
        const cat = (l.category || '').toUpperCase();
        const base = { fuente: 'caja', hora: l.hora, t: encSeg(l.hora), operator: l.operator, details: l.details, category: l.category, logId: l.id };
        if (cat === 'YASTAS_RECARGA') {
          // Recarga pagada con terminal: amount = 0 en bitácora; el monto real está en details.
          const monto = Math.abs(l.amount) || encMontoDeDetalle(l.details);
          ops.push({ ...base, id: 'c' + l.id, tipo: 'RECARGA', monto });
        } else if (cat === 'YASTAS' || cat === 'YASTAS_GETNET') {
          ops.push({ ...base, id: 'c' + l.id, tipo: l.amount >= 0 ? 'DEPÓSITO' : 'RETIRO', monto: Math.abs(l.amount) });
        } else if (cat === 'RE-DEPÓSITO' && l.extraData) {
          (l.extraData.retiros || []).forEach((r, k) => ops.push({ ...base, id: `c${l.id}r${k}`, tipo: 'RETIRO', monto: Math.abs(r), details: 'Re-depósito · retiro virtual' }));
          if (l.extraData.deposito) ops.push({ ...base, id: `c${l.id}d`, tipo: 'DEPÓSITO', monto: Math.abs(l.extraData.deposito), details: 'Re-depósito · depósito' });
        }
      });
      return ops;
    }
    function encOpsCajaOtros(logs) {
      return logs.filter((l) => { const c = (l.category || '').toUpperCase(); return !c.startsWith('YASTAS') && c !== 'RE-DEPÓSITO' && Math.abs(l.amount) > 0 && !['APERTURA', 'CIERRE', 'AJUSTE_DE_SALDO'].includes(c); })
        .map((l) => ({ hora: l.hora, t: encSeg(l.hora), monto: Math.abs(l.amount), category: l.category, operator: l.operator, details: l.details }));
    }

    // ---------- Hipótesis de error de captura (solo entre huérfanos) ----------
    function encDigitos(n) { return String(Math.round(n * 100)); }
    function encUnDigitoMenos(corto, largo) {
      if (largo.length !== corto.length + 1) return false;
      for (let i = 0; i < largo.length; i++) if (largo.slice(0, i) + largo.slice(i + 1) === corto) return true;
      return false;
    }
    function encTranspuestos(a, b) {
      if (a.length !== b.length || a === b) return false;
      for (let i = 0; i < a.length - 1; i++) if (a.slice(0, i) + a[i + 1] + a[i] + a.slice(i + 2) === b) return true;
      return false;
    }
    function encHipotesisMonto(mp, mc) {
      if (!mp || !mc || mp === mc) return null;
      const r = +(mp / mc).toFixed(4);
      if (r === 10 || r === 100 || r === 1000) return { tipo: 'ceros', texto: `faltó ${r === 10 ? 'un cero' : r === 100 ? 'dos ceros' : 'tres ceros'} al capturar (o se corrió el punto)`, correcto: mp };
      if (r === 0.1 || r === 0.01 || r === 0.001) return { tipo: 'ceros', texto: `se capturó ${r === 0.1 ? 'un cero' : 'ceros'} de más (o se corrió el punto)`, correcto: mp };
      const dp = encDigitos(mp), dc = encDigitos(mc);
      if (encUnDigitoMenos(dc, dp)) return { tipo: 'digito', texto: 'faltó un dígito al capturar', correcto: mp };
      if (encUnDigitoMenos(dp, dc)) return { tipo: 'digito', texto: 'se capturó un dígito de más', correcto: mp };
      if (encTranspuestos(dp, dc)) return { tipo: 'transpuestos', texto: 'dos dígitos quedaron al revés', correcto: mp };
      return null;
    }

    // ---------- Motor de cruce ----------
    function encuadrarYastas(portal, caja, otrosCaja = []) {
      const libresP = new Set(portal.map((p) => p.id)), libresC = new Set(caja.map((c) => c.id));
      const pares = [];
      const pasos = [
        { key: 'exacto',  estado: 'good', label: 'Cuadra exacto',      cond: (p, c) => c.monto === p.montoTotal, ventana: ENC_VENTANA_MIN },
        { key: 'sin-com', estado: 'warn', label: 'Cuadra sin comisión', cond: (p, c) => p.montoOperacion !== p.montoTotal && c.monto === p.montoOperacion, ventana: ENC_VENTANA_MIN },
        { key: 'aprox',   estado: 'warn', label: 'Varía',              cond: (p, c) => { const d = Math.abs(c.monto - p.montoTotal); return d > 0 && (d <= ENC_TOL_ABS || d / p.montoTotal <= ENC_TOL_PCT); }, ventana: ENC_VENTANA_MIN },
        { key: 'hora',    estado: 'warn', label: 'Otra hora',          cond: (p, c) => c.monto === p.montoTotal, ventana: 24 * 60 },
      ];
      const correrPaso = (paso) => {
        const cands = [];
        portal.forEach((p) => { if (!libresP.has(p.id)) return; caja.forEach((c) => {
          if (!libresC.has(c.id) || c.tipo !== p.tipo) return;
          const dt = Math.abs(c.t - p.t) / 60;
          if (dt <= paso.ventana && paso.cond(p, c)) cands.push({ p, c, dt });
        }); });
        cands.sort((a, b) => a.dt - b.dt);
        cands.forEach(({ p, c, dt }) => {
          if (!libresP.has(p.id) || !libresC.has(c.id)) return;
          libresP.delete(p.id); libresC.delete(c.id);
          pares.push({ p, c, paso: paso.key, estado: paso.estado, label: paso.label, dt, diff: c.monto - p.montoTotal });
        });
      };
      const orfP = () => portal.filter((p) => libresP.has(p.id));
      const orfC = () => caja.filter((c) => libresC.has(c.id));
      const marcarError = (p, c, h, extra = {}) => { if (p) libresP.delete(p.id); if (c) libresC.delete(c.id); pares.push({ p, c, paso: 'error', estado: 'bad', label: 'Posible error de captura', hipotesis: h, ...extra }); };
      const erroresMonto = (ventanaMin) => {
        const cand = [];
        orfP().forEach((p) => orfC().forEach((c) => {
          const dt = Math.abs(c.t - p.t) / 60;
          if (dt > ventanaMin) return;
          if (c.tipo === p.tipo) { const hm = encHipotesisMonto(p.montoTotal, c.monto); if (hm) cand.push({ p, c, dt, prio: 1, h: hm }); }
          else if (c.tipo !== 'RECARGA' && p.tipo !== 'RECARGA') {
            const d = Math.abs(c.monto - p.montoTotal);
            if (d === 0 || d <= ENC_TOL_ABS || d / p.montoTotal <= ENC_TOL_PCT) {
              cand.push({ p, c, dt, prio: d === 0 ? 2 : 3, h: { tipo: 'sentido', texto: `en caja se capturó como ${c.tipo.toLowerCase()} y en Yastás fue ${p.tipo.toLowerCase()}`, correcto: p.montoTotal } });
            }
          }
        }));
        cand.sort((a, b) => a.prio - b.prio || a.dt - b.dt);
        cand.forEach(({ p, c, h }) => { if (libresP.has(p.id) && libresC.has(c.id)) marcarError(p, c, h); });
      };

      // Orden: exacto → sin comisión → aproximado → ERROR CERCANO (≤10 min) → otra hora → error lejano.
      // Un error de tecleo a segundos de distancia gana sobre una coincidencia exacta a una hora de distancia.
      correrPaso(pasos[0]); correrPaso(pasos[1]); correrPaso(pasos[2]);
      erroresMonto(10);
      correrPaso(pasos[3]);
      erroresMonto(ENC_VENTANA_ERR);

      // Dos en una: un huérfano de un lado = suma de dos del otro (mismo tipo, cerca en hora)
      const buscarSuma = (uno, lista, key) => {
        const objetivo = +(key === 'monto' ? uno.montoTotal : uno.monto).toFixed(2);
        const cerca = lista.filter((x) => x.tipo === uno.tipo && Math.abs(x.t - uno.t) / 60 <= ENC_VENTANA_ERR);
        for (let i = 0; i < cerca.length; i++) for (let j = i + 1; j < cerca.length; j++) {
          if (+(cerca[i][key] + cerca[j][key]).toFixed(2) === objetivo) return [cerca[i], cerca[j]];
        }
        return null;
      };
      orfP().forEach((p) => {
        const par = buscarSuma(p, orfC(), 'monto'); if (!par) return;
        const [c1, c2] = par;
        marcarError(p, { ...c1, monto: +(c1.monto + c2.monto).toFixed(2), details: `Capturada en dos partes: ${fmt.format(c1.monto)} (${c1.hora.slice(0, 5)}) + ${fmt.format(c2.monto)} (${c2.hora.slice(0, 5)})` },
          { tipo: 'suma', texto: 'en caja se capturó en dos partes lo que en Yastás fue una sola operación', correcto: p.montoTotal });
        libresC.delete(c2.id);
      });
      orfC().forEach((c) => {
        const par = buscarSuma(c, orfP(), 'montoTotal'); if (!par) return;
        const [p1, p2] = par;
        marcarError({ ...p1, montoTotal: +(p1.montoTotal + p2.montoTotal).toFixed(2), montoTerminal: +(p1.montoTerminal + p2.montoTerminal).toFixed(2), descripcion: `${p1.descripcion} + ${p2.descripcion}`, servicio: `2 operaciones: ${fmt.format(p1.montoTotal)} (${p1.hora.slice(0, 5)}) + ${fmt.format(p2.montoTotal)} (${p2.hora.slice(0, 5)})` }, c,
          { tipo: 'suma', texto: 'en caja se capturó como una sola operación lo que en Yastás fueron dos', correcto: null, separar: [p1.montoTotal, p2.montoTotal] });
        libresP.delete(p2.id);
      });
      // Capturado dos veces en caja
      orfC().forEach((c) => {
        const gemela = pares.find((x) => x.c && x.p && x.c.id !== c.id && x.c.tipo === c.tipo && x.c.monto === c.monto && Math.abs(x.c.t - c.t) / 60 <= 30);
        if (gemela) marcarError(null, c, { tipo: 'duplicado', texto: `ya está registrada a las ${gemela.c.hora.slice(0, 5)} (${gemela.c.operator}); parece capturada dos veces`, correcto: 0 });
      });
      // Capturado en otra cuenta (ej. Banorte) en vez de Yastás
      orfP().forEach((p) => {
        const otro = otrosCaja.find((o) => o.monto === p.montoTotal && Math.abs(o.t - p.t) / 60 <= ENC_VENTANA_ERR);
        if (otro) marcarError(p, null, { tipo: 'categoria', texto: `en caja se capturó como "${otro.category}" (${otro.hora.slice(0, 5)}, ${otro.operator}) en vez de Yastás`, correcto: p.montoTotal }, { cajaOtra: otro });
      });

      portal.forEach((p) => { if (libresP.has(p.id)) pares.push({ p, c: null, paso: 'solo-portal', estado: 'bad', label: 'No registrado en caja' }); });
      caja.forEach((c) => { if (libresC.has(c.id)) pares.push({ p: null, c, paso: 'solo-caja', estado: 'bad', label: 'No existe en Yastás' }); });

      // Ganancia por pareja (no aplica a errores): terminal real − lo que la caja le cargó a la terminal.
      pares.forEach((x) => {
        if (!x.p || !x.c || x.paso === 'error') return;
        const g = x.p.operacion === 'CASH-OUT' ? x.p.montoTerminal - x.c.monto : x.c.monto - x.p.montoTerminal;
        x.ganancia = Math.round(g * 100) / 100;
        if (x.ganancia < 0) { x.estado = 'bad'; x.label = 'Faltante en caja'; }
        else if (x.ganancia > 0 && x.paso !== 'exacto') { x.estado = 'warn'; x.label = 'Ganancia a ajustar'; }
      });
      pares.sort((a, b) => ((a.p || a.c).t) - ((b.p || b.c).t));
      return pares;
    }

    // ---------- Datos: caja del día (memoria local) ----------
    function encCargarCajaDelDia(fecha) {
      const historico = DB.get('historical_logs_by_date', {}) || {};
      const todos = [...(DB.get('logs', []) || []), ...(historico[fecha] || [])];
      const vistos = new Set(), out = [];
      todos.forEach((l) => {
        if (!l) return;
        const { fecha: f, hora } = encFechaHoraLocal(l);
        if (f !== fecha) return;
        const k = String(l.id || `${l.timestamp}|${l.amount}|${l.category}`);
        if (vistos.has(k)) return;
        vistos.add(k);
        out.push({ id: k, hora, timestamp: l.timestamp, category: l.category, amount: parseFloat(l.amount) || 0, operator: l.operator || 'Sistema', details: l.details || '', extraData: l.extraData || l.redepExtraData || null });
      });
      return out;
    }

    // ---------- Datos: portal (Supabase) ----------
    async function encCargarPortalDesdeSupabase(fecha) {
      if (!supabaseClient) return [];
      const { data, error } = await supabaseClient.from('yastas_movimientos_portal').select('*').eq('fecha', fecha).order('hora', { ascending: true });
      if (error) throw error;
      return (data || []).map((r) => ({
        hora: String(r.hora).slice(0, 8), tipoCuenta: r.tipo_cuenta, tipoMovimiento: r.tipo_movimiento, descripcion: r.descripcion, operacion: r.operacion,
        montoTotal: parseFloat(r.monto_total) || 0, montoOperacion: parseFloat(r.monto_operacion) || 0, comision: parseFloat(r.comision) || 0, ganancia: parseFloat(r.ganancia) || 0,
        servicio: r.servicio, status: r.status, emisor: r.emisor, idOperacion: r.id_operacion,
      }));
    }
    async function encCargarAcumuladoAjuste(fecha) {
      if (!supabaseClient) return { monto: 0, veces: 0, log_ids: [] };
      const { data } = await supabaseClient.from('yastas_encuadre_ajustes').select('monto,veces,log_ids').eq('fecha', fecha).eq('concepto', 'ganancia_terminal').maybeSingle();
      return data ? { monto: parseFloat(data.monto) || 0, veces: data.veces || 0, log_ids: data.log_ids || [] } : { monto: 0, veces: 0, log_ids: [] };
    }

    // Intentos abandonados con PIN incorrecto (tabla caja_pin_fallidos + los que este equipo aún no envía).
    async function encCargarPinFallidos(fecha) {
      let filas = [];
      if (supabaseClient) {
        try {
          const { data, error } = await supabaseClient.from('caja_pin_fallidos').select('hora,servicio,tipo,montos,intentos').eq('fecha', fecha);
          if (!error) filas = data || [];
        } catch (e) {}
      }
      try { (JSON.parse(localStorage.getItem(PIN_FALLIDOS_PEND_KEY) || '[]') || []).forEach((f) => { if (f && f.fecha === fecha) filas.push(f); }); } catch (e) {}
      return filas.map((f) => ({ hora: String(f.hora || '').slice(0, 8), t: encSeg(f.hora), servicio: f.servicio, tipo: f.tipo, intentos: f.intentos || 1, montos: (f.montos || []).map((m) => parseFloat(m) || 0) }));
    }
    // Empata cada "Falta en caja" con el intento fallido más cercano en hora (mismo monto, hasta 60 min).
    function encPistasPinFallido(pares, intentos) {
      const out = new Map();
      if (!intentos || !intentos.length) return out;
      const cands = [];
      pares.forEach((par, i) => {
        if (par.paso !== 'solo-portal' || !par.p) return;
        const montosP = [par.p.montoTotal, par.p.montoOperacion, par.p.montoTerminal].filter((m) => m > 0);
        intentos.forEach((it, j) => {
          const dt = Math.abs(it.t - par.p.t) / 60;
          if (dt > 60) return;
          if (it.montos.some((m) => montosP.some((mp) => Math.abs(m - mp) < 0.01))) cands.push({ i, j, dt });
        });
      });
      cands.sort((a, b) => a.dt - b.dt);
      const usadosP = new Set(), usadosI = new Set();
      cands.forEach(({ i, j }) => { if (usadosP.has(i) || usadosI.has(j)) return; usadosP.add(i); usadosI.add(j); out.set(pares[i], intentos[j]); });
      return out;
    }

    async function encCargarAjustesDia(fecha) {
      if (!supabaseClient) return {};
      const { data, error } = await supabaseClient.from('yastas_encuadre_ajustes').select('concepto,monto,operador,aplicado_en').eq('fecha', fecha);
      if (error) throw error;
      const out = {}; (data || []).forEach((r) => { out[r.concepto] = { ...r, monto: parseFloat(r.monto) || 0 }; });
      return out;
    }

    // ---------- Importar el XLSX del portal a Supabase ----------
    function encCeldaFecha(v) {
      if (v instanceof Date) return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`;
      if (typeof v === 'number' && window.XLSX) { const d = XLSX.SSF.parse_date_code(v); return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`; }
      return String(v || '').trim().slice(0, 10);
    }
    function encCeldaHora(v) {
      if (v instanceof Date) return `${String(v.getHours()).padStart(2, '0')}:${String(v.getMinutes()).padStart(2, '0')}:${String(v.getSeconds()).padStart(2, '0')}`;
      if (typeof v === 'number') { const s = Math.round((v % 1) * 86400); return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
      return String(v || '00:00:00').trim().slice(0, 8);
    }
    function encNum(v) { const n = parseFloat(String(v ?? '').replace(/[$,\s]/g, '')); return isNaN(n) ? 0 : n; }

    async function cargarReporteYastasDesdeArchivo(file) {
      if (!file) return;
      if (!window.XLSX) { mostrarToast('No se pudo cargar el lector de Excel (sin internet?). Intenta de nuevo.', 'error'); return; }
      if (!supabaseClient) { mostrarToast('Sin conexión a Supabase: no se puede guardar el reporte.', 'error'); return; }
      try {
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array', cellDates: true });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const filas = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: true });
        // Fila 0 = filtros del reporte, fila 1 = encabezados, datos desde la fila 2.
        const idxHdr = filas.findIndex((r) => r && r.some((x) => String(x).trim() === 'ID Operación'));
        if (idxHdr < 0) { mostrarToast('Ese archivo no parece el "Reporte de Movimientos" de Yastás (no tiene la columna "ID Operación").', 'error'); return; }
        const hdr = filas[idxHdr].map((x) => String(x ?? '').trim());
        const col = (nombre) => hdr.indexOf(nombre);
        const iFecha = col('Fecha'), iHora = col('Hora'), iTipoC = col('Tipo Cuenta'), iTipoM = col('Tipo Movimiento'), iDesc = col('Descripción'), iOp = col('Operación'),
          iId = col('ID Operación'), iTot = col('Monto Total'), iOpM = col('Monto Operación'), iServ = col('Servicio'), iSt = col('Status'), iComUF = col('Comisión UF'), iIva = col('Iva Comisión'), iGan = col('Ganancia'), iEm = col('Nombre Emisor');
        const rows = [];
        for (let r = idxHdr + 1; r < filas.length; r++) {
          const f = filas[r]; if (!f || !f[iId]) continue;
          const tipoMov = String(f[iTipoM] ?? '').trim();
          rows.push({
            fecha: encCeldaFecha(f[iFecha]), hora: encCeldaHora(f[iHora]), id_operacion: String(f[iId]).trim(),
            tipo_movimiento: tipoMov, descripcion: String(f[iDesc] ?? '').trim(), operacion: String(f[iOp] ?? '').trim(),
            monto_total: encNum(f[iTot]), monto_operacion: encNum(f[iOpM]), comision: +(encNum(f[iComUF]) + encNum(f[iIva])).toFixed(2), ganancia: encNum(f[iGan]),
            servicio: String(f[iServ] ?? '').trim(), status: String(f[iSt] ?? '').trim(), emisor: String(f[iEm] ?? '').trim(), tipo_cuenta: String(f[iTipoC] ?? '').trim(),
            es_interno: !(tipoMov === 'OPERACIONES FINANCIERAS' || tipoMov === 'RECARGA DE TIEMPO AIRE'), origen: 'manual',
          });
        }
        if (!rows.length) { mostrarToast('El archivo no trae movimientos.', 'warning'); return; }
        // La fecha manda desde el archivo, no desde la pantalla: evita mezclar días.
        const fechas = [...new Set(rows.map((x) => x.fecha))];
        if (fechas.length > 1) { mostrarToast(`El archivo trae ${fechas.length} fechas distintas (${fechas.join(', ')}). Exporta un solo día a la vez.`, 'error'); return; }
        const fechaArchivo = fechas[0];
        if (fechaArchivo !== encState.fecha) {
          mostrarToast(`El archivo es del ${fechaArchivo}; se cambia la vista a ese día.`, 'info');
          encState.fecha = fechaArchivo;
          const inp = document.getElementById('enc-fecha'); if (inp) inp.value = fechaArchivo;
        }
        const { error } = await supabaseClient.from('yastas_movimientos_portal').upsert(rows, { onConflict: 'id_operacion' });
        if (error) throw error;
        const jobId = `manual-${Date.now()}`;
        await supabaseClient.from('yastas_import_jobs').upsert({ job_id: jobId, fecha: fechaArchivo, estado: 'importado', paso: 'upsert', detalle: `${rows.length} filas desde ${file.name}`, filas: rows.length, origen: 'manual', actualizado_en: new Date().toISOString() });
        // Purgar movimientos con más de 30 días de antigüedad (regla de retención estricta)
        try {
          const d7 = new Date(); d7.setDate(d7.getDate() - 30);
          const lim7 = d7.toISOString().slice(0, 10);
          await supabaseClient.from('yastas_movimientos_portal').delete().lt('fecha', lim7);
          await supabaseClient.from('yastas_import_jobs').delete().lt('fecha', lim7);
          await supabaseClient.from('yastas_encuadre_ajustes').delete().lt('fecha', lim7);
        } catch (e) {}
        mostrarToast(`Reporte cargado: ${rows.length} filas del ${fechaArchivo}.`, 'success');
        await encRecargar();
      } catch (err) {
        console.error('[Encuadre] error al importar:', err);
        const msg = /relation .* does not exist|schema cache/i.test(String(err.message || err)) ? 'Faltan las tablas del encuadre en Supabase (aplica la migración 20260912230000_encuadre_yastas.sql).' : `No se pudo importar: ${err.message || err}`;
        mostrarToast(msg, 'error');
      }
    }

    // ---------- Abrir / cerrar / recargar ----------
    async function abrirModalEncuadreYastas(fecha) {
      encState.fecha = fecha || encHoy();
      encState.filtro = 'all'; encState.busqueda = ''; encState.filtroCajero = '';
      const modal = document.getElementById('modal-encuadre-yastas'); if (!modal) return;
      const panel = document.getElementById('enc-panel');
      if (panel && !panel.dataset.temaFijado) panel.setAttribute('data-enc-theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');
      const btnTema = document.getElementById('enc-btn-tema');
      if (btnTema && panel) btnTema.textContent = panel.getAttribute('data-enc-theme') === 'dark' ? '☀️ Modo Claro' : '🌙 Modo Oscuro';
      const inp = document.getElementById('enc-fecha'); if (inp) { inp.value = encState.fecha; inp.max = encHoy(); }
      const buscar = document.getElementById('enc-buscar'); if (buscar) buscar.value = '';
      const selCaj = document.getElementById('enc-filtro-cajero'); if (selCaj) selCaj.value = '';
      modal.classList.remove('hidden');
      if (window.lucide) lucide.createIcons();
      await encRecargar();
    }
    function cerrarModalEncuadreYastas() {
      const modal = document.getElementById('modal-encuadre-yastas'); if (modal) modal.classList.add('hidden');
    }
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const modal = document.getElementById('modal-encuadre-yastas');
        if (modal && !modal.classList.contains('hidden')) {
          const reglas = document.getElementById('enc-reglas');
          if (reglas && reglas.open) {
            reglas.close();
          } else {
            cerrarModalEncuadreYastas();
          }
        }
      }
    });
    async function cambiarFechaEncuadre(fecha) {
      if (!fecha) return;
      encState.fecha = fecha; encState.filtro = 'all'; encState.filtroCajero = '';
      await encRecargar();
    }

    function solicitarDescargaAutomaticaYastas() {
      const fecha = (encState && encState.fecha) || encHoy();
      const btn = document.getElementById('enc-btn-descarga-auto');
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> Descargando del portal...';
        if (window.lucide) lucide.createIcons();
      }

      mostrarToast(`Iniciando descarga de Yastás para el día ${fecha}…`, 'info');

      // Comunicar a través del puente de la extensión
      window.postMessage({
        tipo: 'YASTAS_SOLICITAR_DESCARGA',
        fecha,
        jobId: `auto-${Date.now()}`
      }, '*');

      // Timeout de seguridad amplio (90s) solo por si la extensión falla o se interrumpe la red,
      // para evitar que el botón quede congelado indefinidamente ante un error fatal.
      if (window._yastasTimeoutSeguridad) clearTimeout(window._yastasTimeoutSeguridad);
      window._yastasTimeoutSeguridad = setTimeout(() => {
        const b = document.getElementById('enc-btn-descarga-auto');
        if (b && b.disabled && !window._encRecargandoAuto) {
          b.disabled = false;
          b.innerHTML = '<i data-lucide="cloud-download" class="w-4 h-4"></i> Descargar del portal';
          if (window.lucide) lucide.createIcons();
          mostrarToast('Tiempo límite de espera alcanzado. Intente de nuevo si no se completó.', 'warning');
        }
      }, 90000);
    }

    window.addEventListener('message', (ev) => {
      if (!ev.data) return;
      if (ev.data.tipo === 'YASTAS_DESCARGA_INICIADA') {
        const btn = document.getElementById('enc-btn-descarga-auto');
        if (btn) {
          btn.disabled = true;
          btn.innerHTML = '<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> Descargando del portal...';
          if (window.lucide) lucide.createIcons();
        }
        mostrarToast('Conectando al portal en segundo plano. Generando reporte...', 'info');
      } else if (ev.data.tipo === 'YASTAS_DESCARGA_ERROR') {
        if (window._yastasTimeoutSeguridad) clearTimeout(window._yastasTimeoutSeguridad);
        mostrarToast(`Aviso de extensión Yastás: ${ev.data.error}`, 'error');
        const btn = document.getElementById('enc-btn-descarga-auto');
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '<i data-lucide="cloud-download" class="w-4 h-4"></i> Descargar del portal';
          if (window.lucide) lucide.createIcons();
        }
      } else if (ev.data.tipo === 'YASTAS_PORTAL_CERRADO' || ev.data.tipo === 'YASTAS_IMPORTACION_COMPLETA') {
        if (window._encRecargandoAuto) return;
        window._encRecargandoAuto = true;
        const btn = document.getElementById('enc-btn-descarga-auto');
        if (btn) {
          btn.disabled = true;
          btn.innerHTML = '<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> Cargando datos...';
          if (window.lucide) lucide.createIcons();
        }
        mostrarToast('Portal finalizado. Actualizando encuadre en 2 segundos…', 'info');
        setTimeout(async () => {
          try {
            if (typeof encRecargar === 'function') {
              await encRecargar();
            }
            mostrarToast('¡Encuadre actualizado con los datos de Yastás!', 'success');
          } catch (errRecarga) {
            console.error('Error al recargar encuadre:', errRecarga);
            mostrarToast('Error al recargar datos del encuadre', 'error');
          } finally {
            if (window._yastasTimeoutSeguridad) clearTimeout(window._yastasTimeoutSeguridad);
            window._encRecargandoAuto = false;
            const b = document.getElementById('enc-btn-descarga-auto');
            if (b) {
              b.disabled = false;
              b.innerHTML = '<i data-lucide="cloud-download" class="w-4 h-4"></i> Descargar del portal';
              if (window.lucide) lucide.createIcons();
            }
          }
        }, 2000);
      }
    });
    function alternarTemaEncuadre() {
      const panel = document.getElementById('enc-panel'); if (!panel) return;
      const nuevo = panel.getAttribute('data-enc-theme') === 'dark' ? 'light' : 'dark';
      panel.setAttribute('data-enc-theme', nuevo); panel.dataset.temaFijado = '1';
      const btn = document.getElementById('enc-btn-tema'); if (btn) btn.textContent = nuevo === 'dark' ? '☀️ Modo Claro' : '🌙 Modo Oscuro';
    }
    function tamanoLetraEncuadre(px) { const panel = document.getElementById('enc-panel'); if (panel) panel.style.setProperty('--enc-font', px); }
    function filtrarEncuadrePorTexto(q) { encState.busqueda = q || ''; encRenderTabla(); }
    function filtrarEncuadrePorCajero(nombre) {
      encState.filtroCajero = encState.filtroCajero === nombre ? '' : (nombre || '');
      const sel = document.getElementById('enc-filtro-cajero');
      if (sel) sel.value = encState.filtroCajero;
      encRenderTabla();
    }
    function filtrarEncuadre(clave) {
      encState.filtro = clave;
      document.querySelectorAll('#enc-kpis .enc-kpi').forEach((b) => b.classList.toggle('active', b.dataset.filtro === clave));
      const etiquetas = { all: 'Todas las operaciones', warn: 'Por ajustar', error: 'Errores de captura', huerfano: 'Sin pareja', good: 'Cuadran exacto', recarga: 'Recargas' };
      const lbl = document.getElementById('enc-filtro-activo'); if (lbl) lbl.textContent = `Mostrando: ${etiquetas[clave] || 'Todo'}`;
      encRenderTabla();
    }

    async function encRecargar() {
      const fecha = encState.fecha;
      const txt = document.getElementById('enc-fecha-texto');
      if (txt) { const f = new Date(fecha + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); txt.textContent = f.charAt(0).toUpperCase() + f.slice(1); }
      const sincEl = document.getElementById('enc-sinc-texto');
      if (sincEl) {
        const ahora = new Date();
        sincEl.textContent = `· Sincronizado ${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')} hrs`;
      }
      const cajaLogs = encCargarCajaDelDia(fecha);
      let portalFilas = [];
      encState.ajustesDia = {};
      try {
        portalFilas = await encCargarPortalDesdeSupabase(fecha);
        const ac = await encCargarAcumuladoAjuste(fecha);
        encState.acumulado = ac.monto; encState.veces = ac.veces;
        encState.ajustesDia = await encCargarAjustesDia(fecha);
      } catch (err) {
        console.error('[Encuadre] Supabase:', err);
        mostrarToast(/does not exist|schema cache/i.test(String(err.message || err)) ? 'Faltan las tablas del encuadre en Supabase (aplica la migración).' : 'No se pudo leer el reporte del portal desde Supabase.', 'error');
      }
      const { ops: portal, internos } = encOpsPortal(portalFilas);
      encState.portalFilas = portalFilas; encState.internos = internos;
      encState.caja = encOpsCaja(cajaLogs); encState.otrosCaja = encOpsCajaOtros(cajaLogs);
      // Salidas BBVA (efectivo de la charola que se lleva a fondear la terminal): del día y del día anterior,
      // porque el efectivo suele salir un día y el abono aparece en el portal al siguiente.
      const dPrev = new Date(fecha + 'T12:00:00'); dPrev.setDate(dPrev.getDate() - 1);
      const fechaPrev = `${dPrev.getFullYear()}-${String(dPrev.getMonth() + 1).padStart(2, '0')}-${String(dPrev.getDate()).padStart(2, '0')}`;
      encState.bbva = [...encCargarCajaDelDia(fechaPrev).map((l) => ({ ...l, fecha: fechaPrev })), ...cajaLogs.map((l) => ({ ...l, fecha }))]
        .filter((l) => (l.category || '').toUpperCase() === 'BBVA' && Math.abs(l.amount) > 0);
      encState.pares = encuadrarYastas(portal, encState.caja, encState.otrosCaja);
      encState.pistasPin = encPistasPinFallido(encState.pares, await encCargarPinFallidos(fecha));
      encRender();
    }

    // ---------- Render ----------
    function encRender() {
      const { pares, caja, portalFilas, internos, fecha } = encState;
      const sinDatos = document.getElementById('enc-sin-datos'), contenido = document.getElementById('enc-contenido');
      const btnAj = document.getElementById('enc-btn-ajustar'), infoAj = document.getElementById('enc-ajuste-info');
      if (!portalFilas.length) {
        sinDatos.classList.remove('hidden'); contenido.classList.add('hidden');
        sinDatos.innerHTML = `<div style="font-size:2.2em">📄</div><div class="mt-2">Todavía no hay reporte del portal para el <b>${encEsc(fecha)}</b>.</div><div class="mt-1 text-[0.9em]" style="color:var(--enc-ink2)">Expórtalo en Yastás (Consultas → Reporte de Movimientos → EXPORTAR) y súbelo con <b>Cargar reporte del portal</b>. La caja tiene <b>${caja.length}</b> operaciones Yastás ese día.</div>`;
        if (btnAj) { btnAj.disabled = true; btnAj.textContent = '⚡ Ajustar Terminal Yastás'; }
        if (infoAj) infoAj.textContent = 'Carga el reporte del portal para calcular la ganancia del día.';
        return;
      }
      sinDatos.classList.add('hidden'); contenido.classList.remove('hidden');

      const nCuadra = pares.filter((x) => x.paso === 'exacto').length;
      const nSoloP = pares.filter((x) => x.paso === 'solo-portal').length, nSoloC = pares.filter((x) => x.paso === 'solo-caja').length;
      const nError = pares.filter((x) => x.paso === 'error').length, nHora = pares.filter((x) => x.paso === 'hora').length;
      const conGan = pares.filter((x) => x.ganancia > 0), conFalt = pares.filter((x) => x.ganancia < 0);
      const sumGan = Math.round(conGan.reduce((s, x) => s + x.ganancia, 0) * 100) / 100;
      const sumFalt = Math.round(conFalt.reduce((s, x) => s + x.ganancia, 0) * 100) / 100;
      const concepto = (x) => x.p.tipo === 'RECARGA' ? 'Recargas' : (/ODP/i.test(x.p.descripcion || '') ? 'Vales (ODP)' : 'Otros');
      const desglose = {}; conGan.forEach((x) => { desglose[concepto(x)] = Math.round(((desglose[concepto(x)] || 0) + x.ganancia) * 100) / 100; });
      const desgloseTxt = Object.entries(desglose).map(([k, v]) => `${k} +${fmt.format(v)}`).join(' · ');
      const nPorAjustar = pares.filter((x) => (x.ganancia && x.ganancia !== 0) || ['sin-com', 'aprox', 'hora'].includes(x.paso)).length;
      const recP = pares.filter((x) => x.p && x.p.tipo === 'RECARGA'), recC = caja.filter((c) => c.tipo === 'RECARGA');
      encState.sumGan = sumGan; encState.desglose = desglose;

      // Banner en español llano
      const hero = document.getElementById('enc-hero'), ico = document.getElementById('enc-hero-ico'), tit = document.getElementById('enc-hero-titulo'), desc = document.getElementById('enc-hero-desc');
      const problemas = nSoloP + nSoloC + conFalt.length + nError;
      if (problemas === 0 && sumGan === 0) {
        hero.className = 'enc-hero good'; ico.textContent = '✅'; tit.textContent = '¡Excelente! Todo cuadró al centavo';
        desc.innerHTML = `Las ${pares.length} operaciones de la caja coinciden con la terminal Yastás.${nHora ? ` ${nHora} se registró a otra hora, pero con la cantidad correcta.` : ''}`;
      } else if (problemas === 0) {
        hero.className = 'enc-hero good'; ico.textContent = '⚡'; tit.textContent = `Todo cuadra. Hay ${fmt.format(sumGan)} de ganancia por pasar a la terminal`;
        desc.innerHTML = `${nCuadra} operaciones coinciden con lo que pagó o recibió el cliente. ${conGan.length} dejaron comisión (${encEsc(desgloseTxt)}) que la terminal Yastás ya tiene y la caja todavía no. Da clic en <b>⚡ Ajustar Terminal Yastás</b> abajo.${nHora ? ` ${nHora} se registró a otra hora, con la cantidad correcta.` : ''}`;
      } else {
        hero.className = 'enc-hero' + (nError || nSoloP || nSoloC ? ' bad' : ''); ico.textContent = '⚠️';
        tit.textContent = `Atención: ${problemas} ${problemas === 1 ? 'operación necesita' : 'operaciones necesitan'} revisión`;
        const partes = [];
        if (nError) partes.push(`<b>${nError}</b> con posible error de captura (monto mal tecleado, duplicada, sentido invertido…)`);
        if (nSoloP) partes.push(`<b>${nSoloP}</b> del portal no se registr${nSoloP === 1 ? 'ó' : 'aron'} en la caja`);
        if (nSoloC) partes.push(`<b>${nSoloC}</b> de la caja no aparece${nSoloC === 1 ? '' : 'n'} en Yastás`);
        if (conFalt.length) partes.push(`<b>${conFalt.length}</b> con faltante en caja (${fmt.format(Math.abs(sumFalt))})`);
        desc.innerHTML = `${partes.join('; ')}. Usa las tarjetas rojas para verlas. ${nCuadra} operaciones sí cuadran${sumGan ? ` y hay ${fmt.format(sumGan)} de ganancia por pasar a la terminal` : ''}.`;
      }

      // KPIs = filtros
      const kpis = [
        { key: 'all', cls: 'accent', label: 'Ver todo', n: pares.length, sub: 'Todas las operaciones' },
        { key: 'warn', cls: 'warn', label: 'Por ajustar', n: nPorAjustar, sub: sumGan ? `+${fmt.format(sumGan)} a terminal` : 'Sin ajustes' },
        { key: 'error', cls: 'bad', label: 'Errores de captura', n: nError, sub: nError ? 'Con corrección sugerida' : 'Ninguno detectado' },
        { key: 'huerfano', cls: 'bad', label: 'Sin pareja', n: nSoloP + nSoloC, sub: `${nSoloP} portal · ${nSoloC} caja` },
        { key: 'good', cls: 'good', label: 'Cuadran exacto', n: nCuadra, sub: 'Monto y hora OK' },
        { key: 'recarga', cls: 'yastas', label: 'Recargas', n: `${recC.length}/${recP.length}`, sub: 'Caja vs portal' },
      ];
      document.getElementById('enc-kpis').innerHTML = kpis.map((k) => `
        <button type="button" class="enc-kpi ${k.cls} ${encState.filtro === k.key ? 'active' : ''}" data-filtro="${k.key}" onclick="filtrarEncuadre('${k.key}')">
          <span class="lbl">${k.label}</span><span class="n enc-mono">${k.n}</span><span class="sub">${encEsc(k.sub)}</span>
        </button>`).join('');
      const lbl = document.getElementById('enc-filtro-activo'); if (lbl) lbl.textContent = 'Mostrando: ' + ({ all: 'Todas las operaciones', warn: 'Por ajustar', error: 'Errores de captura', huerfano: 'Sin pareja', good: 'Cuadran exacto', recarga: 'Recargas' }[encState.filtro] || 'Todo');

      // Recargas: cobrado / descontado en terminal / utilidad
      const recOk = recP.filter((x) => x.c);
      const sumC = recC.reduce((s, c) => s + c.monto, 0), sumNeto = recOk.reduce((s, x) => s + (x.p.montoTerminal || 0), 0);
      const utilidad = Math.round((recOk.reduce((s, x) => s + x.p.montoTotal, 0) - sumNeto) * 100) / 100;
      document.getElementById('enc-rec-conteo').textContent = recP.length + recC.length === 0 ? 'Hoy no hubo recargas' : `${recP.length} en portal · ${recC.length} en caja`;
      document.getElementById('enc-rec-tiles').innerHTML = `
        <div class="enc-tile"><div class="lbl">Cobrado en caja</div><div class="n enc-mono">${fmt.format(sumC)}</div><div class="text-[0.8em] font-bold" style="color:var(--enc-ink2)">lo que pagó el cliente</div></div>
        <div class="enc-tile"><div class="lbl">Descontado en terminal</div><div class="n enc-mono" style="color:var(--enc-yastas)">${fmt.format(sumNeto)}</div><div class="text-[0.8em] font-bold" style="color:var(--enc-ink2)">neto real según el portal</div></div>
        <div class="enc-tile" style="background:var(--enc-good-soft); border-color:var(--enc-good)"><div class="lbl" style="color:var(--enc-good)">Tu utilidad</div><div class="n enc-mono" style="color:var(--enc-good)">${fmt.format(utilidad)}</div><div class="text-[0.8em] font-bold" style="color:var(--enc-ink2)">${recOk.length} recarga${recOk.length === 1 ? '' : 's'} · va a Terminal Yastás</div></div>`;
      const avisos = [];
      pares.filter((x) => (x.p && x.p.tipo === 'RECARGA') || (x.c && x.c.tipo === 'RECARGA')).forEach((x) => {
        if (x.paso === 'solo-caja') avisos.push(`<div class="enc-callout bad">🚫 Recarga de ${fmt.format(x.c.monto)} cobrada en caja a las ${x.c.hora.slice(0, 5)} por ${encEsc(x.c.operator)}, pero <b>no aparece en Yastás</b>. El cliente pagó y la recarga no salió: hay que reintentarla o devolver.</div>`);
        if (x.paso === 'solo-portal') avisos.push(`<div class="enc-callout warn">⚠️ Recarga ${encEsc(x.p.servicio)} de ${fmt.format(x.p.montoTotal)} a las ${x.p.hora.slice(0, 5)} está en Yastás pero <b>nadie la registró en la caja</b>.</div>`);
      });
      if (!avisos.length) avisos.push(recP.length + recC.length === 0 ? `<div class="enc-callout">Hoy no hubo recargas ni en el portal ni en la caja.</div>` : `<div class="enc-callout good">✅ ${recOk.length} recarga${recOk.length === 1 ? '' : 's'} coincide${recOk.length === 1 ? '' : 'n'} entre la caja y el portal.</div>`);
      document.getElementById('enc-rec-avisos').innerHTML = avisos.join('');

      encRenderFondeos();

      // Internos
      document.getElementById('enc-int-conteo').textContent = `${internos.length} asientos`;
      document.getElementById('enc-int-lista').innerHTML = internos.length ? internos.map((f) => `
        <div class="flex items-center gap-3 py-1.5 border-b" style="border-color:var(--enc-line)">
          <span class="enc-mono text-[0.85em] font-bold" style="color:var(--enc-ink2)">${encEsc(String(f.hora).slice(0, 5))}</span>
          <span class="flex-1"><span class="font-bold">${encEsc(f.descripcion)}</span><span class="block text-[0.8em] font-semibold" style="color:var(--enc-ink2)">${encEsc(f.why)}</span></span>
          <span class="enc-mono font-bold">${fmt.format(f.montoTotal)}</span>
        </div>`).join('') : '<div class="enc-empty">Ninguno.</div>';

      // Botón de ajuste (incremental)
      const delta = Math.round((sumGan - (encState.acumulado || 0)) * 100) / 100;
      if (btnAj) {
        btnAj.disabled = !(delta > 0);
        btnAj.textContent = delta > 0 ? `⚡ Ajustar Terminal Yastás +${fmt.format(delta)}` : (sumGan > 0 ? '✅ Ganancia del día ya aplicada' : 'Sin ganancia pendiente de ajustar');
      }
      if (infoAj) infoAj.textContent = sumGan > 0
        ? `Ganancia del día: ${fmt.format(sumGan)} (${desgloseTxt}). Ya aplicado: ${fmt.format(encState.acumulado || 0)}${encState.veces ? ` en ${encState.veces} ejecución${encState.veces === 1 ? '' : 'es'}` : ''}.`
        : 'Sin ganancia por ajustar en este día.';

      // Población de cajeros en el selector desplegable
      const selCaj = document.getElementById('enc-filtro-cajero');
      if (selCaj) {
        const cajerosUnicos = [...new Set(pares.map((x) => x.c ? x.c.operator : (x.cajaOtra ? x.cajaOtra.operator : null)).filter(Boolean))].sort();
        const cur = encState.filtroCajero || '';
        selCaj.innerHTML = `<option value="">👤 Todos los cajeros (${cajerosUnicos.length})</option>` +
          cajerosUnicos.map((c) => `<option value="${encEsc(c)}" ${cur === c ? 'selected' : ''}>👤 ${encEsc(c)}</option>`).join('');
      }

      encRenderTabla();
    }

    const ENC_MAPA_CAJEROS = {
      'miguel':  { bg: 'rgba(37, 99, 235, 0.15)',  border: '#3B82F6', text: '#1D4ED8', dot: '#2563EB' }, // Azul Rey
      'leticia': { bg: 'rgba(139, 92, 246, 0.15)', border: '#8B5CF6', text: '#6D28D9', dot: '#7C3AED' }, // Morado Intenso
      'ingrid':  { bg: 'rgba(6, 182, 212, 0.15)',  border: '#06B6D4', text: '#0e7490', dot: '#0891B2' }, // Turquesa / Cian
      'dita':    { bg: 'rgba(67, 56, 202, 0.15)',  border: '#6366F1', text: '#3730A3', dot: '#4338CA' }, // Índigo Noche
      'yoyis':   { bg: 'rgba(236, 72, 153, 0.15)', border: '#EC4899', text: '#BE185D', dot: '#DB2777' }, // Rosa Fucsia
      'portal':  { bg: 'rgba(100, 116, 139, 0.15)', border: '#64748B', text: '#334155', dot: '#475569' }, // Gris Pizarra
    };
    function encEstiloCajero(nombre) {
      const str = String(nombre || 'Sistema').trim();
      const k = str.toLowerCase();
      if (ENC_MAPA_CAJEROS[k]) return ENC_MAPA_CAJEROS[k];
      const fallback = [
        { bg: 'rgba(120, 53, 15, 0.15)', border: '#A16207', text: '#78350F', dot: '#92400E' },
        { bg: 'rgba(100, 116, 139, 0.15)', border: '#94A3B8', text: '#475569', dot: '#64748B' },
      ];
      let hash = 0;
      for (let i = 0; i < str.length; i++) { hash = (hash << 5) - hash + str.charCodeAt(i); hash |= 0; }
      return fallback[Math.abs(hash) % fallback.length];
    }

    function encRenderTabla() {
      const { pares, filtro, busqueda, filtroCajero } = encState;
      const tbody = document.getElementById('enc-tabla'), vacia = document.getElementById('enc-tabla-vacia'), conteo = document.getElementById('enc-conteo');
      const q = (busqueda || '').trim().toLowerCase();
      const filtradas = pares.filter((x) => {
        if (filtro === 'warn' && !((x.ganancia && x.ganancia !== 0) || ['sin-com', 'aprox', 'hora'].includes(x.paso))) return false;
        if (filtro === 'error' && x.paso !== 'error') return false;
        if (filtro === 'huerfano' && x.paso !== 'solo-portal' && x.paso !== 'solo-caja') return false;
        if (filtro === 'good' && x.paso !== 'exacto') return false;
        if (filtro === 'recarga' && !((x.p && x.p.tipo === 'RECARGA') || (x.c && x.c.tipo === 'RECARGA'))) return false;
        const quienFiltro = x.c ? x.c.operator : (x.cajaOtra ? x.cajaOtra.operator : 'Portal');
        if (filtroCajero && quienFiltro !== filtroCajero) return false;
        if (q) {
          const t = [x.p && `${x.p.descripcion} ${x.p.servicio} ${x.p.montoTotal} ${x.p.montoTerminal}`, x.c && `${x.c.tipo} ${x.c.details} ${x.c.operator} ${x.c.monto}`].filter(Boolean).join(' ').toLowerCase();
          if (!t.includes(q)) return false;
        }
        return true;
      });
      if (conteo) {
        const extraCajero = filtroCajero ? ` [Cajero: ${filtroCajero}]` : '';
        conteo.textContent = `Mostrando ${filtradas.length} de ${pares.length} operaciones${extraCajero}`;
      }
      vacia.classList.toggle('hidden', filtradas.length > 0);
      tbody.innerHTML = filtradas.map((par) => {
        const { p, c, paso, diff, ganancia, hipotesis, cajaOtra } = par;
        const g = ganancia || 0;
        const clase = paso === 'error' || paso === 'solo-portal' || paso === 'solo-caja' || g < 0 ? 'enc-bad' : (g > 0 || ['aprox', 'sin-com', 'hora'].includes(paso) ? 'enc-warn' : '');
        const quien = c ? c.operator : (cajaOtra ? cajaOtra.operator : 'Portal');
        const col = encEstiloCajero(quien);
        const concepto = p ? p.descripcion : (c ? c.details : '—');
        const sub = p ? `${p.servicio && p.servicio !== '-' ? p.servicio : ''} · ${p.tipo}` : `${c.tipo} en caja`;
        const pHora = p ? p.hora : '—';
        const cHora = c ? c.hora : (cajaOtra ? cajaOtra.hora : '—');
        const pMonto = p ? `${p.tipo === 'RETIRO' ? '−' : '+'}${fmt.format(p.montoTerminal)}` : '—';
        const cMonto = c ? `${c.tipo === 'RETIRO' ? '−' : '+'}${fmt.format(c.monto)}` : (cajaOtra ? `<span style="color:var(--enc-bad);font-size:.85em">${fmt.format(cajaOtra.monto)} en ${encEsc(cajaOtra.category)}</span>` : '—');
        let res = '';
        if (paso === 'error') {
          const hp = hipotesis || {};
          res = `<span class="enc-pill bad">❌ Posible error de captura</span><div class="enc-note bad">${encEsc(hp.texto || '')}</div>${hp.correcto ? `<div class="enc-note">Debería ser <b>${fmt.format(hp.correcto)}</b></div>` : ''}${hp.separar ? `<div class="enc-note">Debería ser ${fmt.format(hp.separar[0])} + ${fmt.format(hp.separar[1])}</div>` : ''}`;
          const corr = encCorreccionDe(par);
          if (corr) {
            const hecho = (encState.ajustesDia || {})[corr.concepto];
            const txt = `${corr.delta > 0 ? '+' : '−'}${fmt.format(Math.abs(corr.delta))}`;
            res += hecho
              ? `<div class="enc-note good">✅ Terminal corregida ${txt} (${encEsc(hecho.operador || '—')})</div>`
              : `<div class="mt-1"><button type="button" class="enc-btn" style="padding:4px 10px;font-size:.8em" onclick="aplicarAjusteEncuadre('${encEsc(corr.concepto)}')">🔧 Corregir terminal ${txt}</button></div><div class="enc-note">El efectivo esperado también difiere; revísalo en el arqueo.</div>`;
          }
        } else if (paso === 'solo-portal') {
          const pista = encState.pistasPin && encState.pistasPin.get(par);
          res = pista
            ? `<span class="enc-pill bad">❌ Falta en caja</span><div class="enc-note warn">🔑 Hubo un intento con PIN incorrecto a las ${encEsc(pista.hora.slice(0, 5))}${pista.intentos > 1 ? ` (${pista.intentos} veces)` : ''} y no se completó</div>`
            : `<span class="enc-pill bad">❌ Falta en caja</span><div class="enc-note bad">Nadie la registró</div>`;
        } else if (paso === 'solo-caja') {
          res = `<span class="enc-pill bad">❌ No está en Yastás</span><div class="enc-note bad">Revisar ticket</div>`;
        } else if (g < 0) {
          res = `<span class="enc-pill bad">❌ Faltante ${fmt.format(Math.abs(g))}</span><div class="enc-note bad">la caja ${p.operacion === 'CASH-OUT' ? 'entregó de más' : 'recibió de menos'}</div>`;
        } else if (g > 0) {
          const yaAjustado = (encState.acumulado || 0) >= (encState.sumGan || 0) && (encState.sumGan || 0) > 0;
          const estadoAj = yaAjustado ? 'ya reflejada en caja' : 'pendiente de sumar a caja';
          const txtCom = p.tipo === 'RECARGA' ? 'comisión de recarga' : (/ODP/i.test(p.descripcion || '') ? 'comisión del vale' : 'comisión');
          res = `<span class="enc-pill ${paso === 'exacto' ? 'good' : 'warn'}">${paso === 'hora' ? '🕒 Otra hora' : '✅ Cuadra'}</span><div class="enc-note warn">⚡ Ganancia +${fmt.format(g)}</div><div class="enc-note">${txtCom} en terminal física · ${estadoAj}</div>`;
        } else if (paso === 'exacto') {
          res = `<span class="enc-pill good">✅ Cuadra exacto</span>`;
        } else if (paso === 'hora') {
          res = `<span class="enc-pill warn">🕒 Otra hora</span><div class="enc-note">misma cantidad, se registró tarde</div>`;
        } else {
          res = `<span class="enc-pill warn">⚠️ Varía por ${fmt.format(Math.abs(diff || 0))}</span>`;
        }
        return `<tr class="${clase}">
          <td><div onclick="filtrarEncuadrePorCajero('${encEsc(quien)}')" title="Clic para ver solo movimientos de ${encEsc(quien)}" style="display:inline-flex;align-items:center;gap:7px;padding:3px 10px;border-radius:999px;background:${col.bg};border:1.5px solid ${col.border};cursor:pointer;user-select:none;transition:transform 0.12s ease;" onmouseenter="this.style.transform='scale(1.05)'" onmouseleave="this.style.transform='scale(1)'"><span style="width:20px;height:20px;border-radius:50%;background:${col.dot};color:#ffffff;display:grid;place-items:center;font-size:0.75em;font-weight:900;flex:none;">${encEsc(String(quien).charAt(0).toUpperCase())}</span><span style="font-weight:800;font-size:0.9em;color:${col.text};white-space:nowrap;">${encEsc(quien)}</span></div></td>
          <td class="enc-op">${encEsc(concepto)}<small>${encEsc(sub)}</small></td>
          <td class="enc-amt ${p && p.tipo === 'RETIRO' ? 'out' : 'in'} enc-mono">
            <div>${pMonto}</div>
            <div class="text-[0.78em] font-bold" style="color:var(--enc-yastas); opacity:0.9">🕒 ${encEsc(pHora)}</div>
          </td>
          <td class="enc-amt ${c && c.tipo === 'RETIRO' ? 'out' : 'in'} enc-mono">
            <div>${cMonto}</div>
            <div class="text-[0.78em] font-bold" style="color:var(--enc-ink2)">🕒 ${encEsc(cHora)}</div>
          </td>
          <td style="text-align:center">${res}</td>
        </tr>`;
      }).join('');
    }

    // ---------- Fondeos y correcciones de captura → Terminal Yastás ----------
    // Un "Abono a inversión" del portal es dinero que entra a la terminal (paga la línea de sobregiro).
    // La caja no lo registra por sí sola, así que se ofrece aplicarlo una sola vez, firmado con PIN.
    // Cada fondeo/corrección queda en yastas_encuadre_ajustes con concepto único (no se puede aplicar dos veces).
    function encFondeosPortal() {
      return (encState.portalFilas || [])
        .filter((f) => (f.tipoMovimiento || '').toUpperCase() === 'ABONO A INVERSION' && (f.status || '').toUpperCase() === 'APROBADA' && f.montoTotal > 0)
        .map((f) => ({ ...f, concepto: `fondeo:${f.idOperacion}` }));
    }
    // Efecto sobre la terminal: CASH-OUT/RETIRO la sube, CASH-IN/DEPÓSITO/RECARGA la baja.
    function encEfectoPortal(p) { return p ? (p.operacion === 'CASH-OUT' ? p.montoTerminal : -p.montoTerminal) : 0; }
    function encEfectoCaja(c) { return c ? (c.tipo === 'RETIRO' ? c.monto : -c.monto) : 0; }
    function encCorreccionDe(x) {
      if (x.paso !== 'error' || (x.hipotesis || {}).tipo === 'categoria') return null;
      const clave = (x.p && x.p.idOperacion) || (x.c && x.c.logId);
      if (!clave) return null;
      const delta = Math.round((encEfectoPortal(x.p) - encEfectoCaja(x.c)) * 100) / 100;
      if (!delta) return null;
      return { concepto: `correccion:${clave}`, delta };
    }

    function encRenderFondeos() {
      const cont = document.getElementById('enc-fondeos'); if (!cont) return;
      const fondeos = encFondeosPortal(), aj = encState.ajustesDia || {};
      if (!fondeos.length) { cont.classList.add('hidden'); cont.innerHTML = ''; return; }
      // Un fondeo ya registrado como salida BBVA (con piezas) NO se vuelve a sumar: la operación BBVA ya subió la terminal.
      const usados = new Set();
      fondeos.forEach((f) => {
        const b = (encState.bbva || []).find((x) => !usados.has(x.id) && Math.abs(Math.abs(x.amount) - f.montoTotal) <= ENC_TOL_ABS);
        if (b) { usados.add(b.id); f.bbva = b; }
      });
      encState.fondeosBbva = new Set(fondeos.filter((f) => f.bbva).map((f) => f.concepto));
      const pend = fondeos.filter((f) => !aj[f.concepto] && !f.bbva);
      cont.classList.remove('hidden');
      cont.innerHTML = `<div class="enc-callout ${pend.length ? 'warn' : 'good'}">
        <div>${pend.length ? `💰 El portal tiene <b>${pend.length}</b> fondeo${pend.length === 1 ? '' : 's'} a la terminal que la caja todavía no ha sumado.` : '✅ Todos los fondeos del portal ya están sumados a la Terminal Yastás.'}</div>
        <div class="text-[0.85em] font-semibold mt-1" style="color:var(--enc-ink2)">Si el dinero <b>salió de la charola</b>, no uses este botón: regístralo como <b>operación BBVA</b> con las piezas que salieron (así baja el efectivo, cuadra el inventario y sube la terminal). Usa <b>Sumar a terminal</b> solo si el dinero vino de fuera de la caja. Revisa también que no esté ya incluido en el saldo de apertura.</div>
        ${fondeos.map((f) => {
          const hecho = aj[f.concepto];
          return `<div class="flex items-center gap-3 flex-wrap mt-2 pt-2 border-t" style="border-color:var(--enc-line)">
            <span class="enc-mono font-bold">${encEsc(String(f.hora).slice(0, 5))}</span>
            <span class="flex-1" style="color:var(--enc-ink)">${encEsc(f.descripcion)} <span class="enc-mono font-black">+${fmt.format(f.montoTotal)}</span></span>
            ${f.bbva ? `<span class="enc-pill good">✅ Registrado como BBVA ${encEsc(f.bbva.fecha.slice(5))} ${encEsc(f.bbva.hora.slice(0, 5))} (${encEsc(f.bbva.operator)})</span>`
              : hecho ? `<span class="enc-pill good">✅ Aplicado por ${encEsc(hecho.operador || '—')}</span>`
                    : `<button type="button" class="enc-btn primary" onclick="aplicarAjusteEncuadre('${encEsc(f.concepto)}')">💰 Sumar a terminal +${fmt.format(f.montoTotal)}</button>`}
          </div>`;
        }).join('')}
      </div>`;
    }

    // Ajuste único por concepto (fondeo:<id> o correccion:<id>), firmado con PIN.
    function aplicarAjusteEncuadre(concepto) {
      if (!supabaseClient) { mostrarToast('Sin conexión a Supabase: el ajuste no se puede registrar.', 'error'); return; }
      if ((encState.ajustesDia || {})[concepto]) { mostrarToast('Ese ajuste ya se aplicó.', 'info'); return; }
      if (encState.fondeosBbva && encState.fondeosBbva.has(concepto)) { mostrarToast('Ese fondeo ya está registrado como operación BBVA; no se suma dos veces.', 'info'); return; }
      let delta = 0, detalle = '';
      if (concepto.startsWith('fondeo:')) {
        const f = encFondeosPortal().find((x) => x.concepto === concepto); if (!f) return;
        delta = f.montoTotal;
        detalle = `fondeo del portal (${f.descripcion}, ${String(f.hora).slice(0, 5)}, ID ${f.idOperacion})`;
      } else {
        const x = (encState.pares || []).find((y) => { const k = encCorreccionDe(y); return k && k.concepto === concepto; }); if (!x) return;
        delta = encCorreccionDe(x).delta;
        const ref = x.p ? `portal ${x.p.tipo.toLowerCase()} ${fmt.format(x.p.montoTerminal)} ${x.p.hora.slice(0, 5)}` : 'sin operación en portal';
        const cap = x.c ? `caja ${x.c.tipo.toLowerCase()} ${fmt.format(x.c.monto)} ${x.c.hora.slice(0, 5)} (${x.c.operator})` : '';
        detalle = `corrección de captura: ${(x.hipotesis || {}).texto || ''} · ${ref}${cap ? ' · ' + cap : ''}`;
      }
      const signo = delta > 0 ? '+' : '−';
      abrirPINModal(`Confirmación de AJUSTE ${signo}${fmt.format(Math.abs(delta))} · Terminal Yastás`, (opName) => encEjecutarAjusteConcepto(opName, concepto, delta, detalle, encState.fecha));
    }

    async function encEjecutarAjusteConcepto(operador, concepto, delta, detalle, fecha) {
      try {
        // Re-verificar en Supabase justo antes, por si otra caja ya lo aplicó.
        const { data: ya } = await supabaseClient.from('yastas_encuadre_ajustes').select('id').eq('fecha', fecha).eq('concepto', concepto).maybeSingle();
        if (ya) { mostrarToast('Ese ajuste ya lo aplicó alguien más.', 'info'); await encRecargar(); return; }
        const balances = DB.get('balances', {});
        const antes = balances.yastasTerminal || 0;
        balances.yastasTerminal = Math.round((antes + delta) * 100) / 100;
        DB.set('balances', balances);
        registrarMovimientoBitacora(operador, 'AJUSTE_DE_SALDO', 0,
          `Encuadre Yastás ${fecha}: ${detalle}. Terminal Yastás: ${fmt.format(antes)} -> ${fmt.format(balances.yastasTerminal)} (${delta > 0 ? '+' : '−'}${fmt.format(Math.abs(delta))}).`);
        const logId = String(((DB.get('logs', []) || [])[0] || {}).id || Date.now());
        const { error } = await supabaseClient.from('yastas_encuadre_ajustes').insert({
          fecha, concepto, monto: Math.round(delta * 100) / 100, veces: 1, detalle, operador, log_ids: [logId], aplicado_en: new Date().toISOString(),
        });
        if (error) throw error;
        mostrarToast(`Terminal Yastás ajustada ${delta > 0 ? '+' : '−'}${fmt.format(Math.abs(delta))} por ${operador}. Registrado en bitácora.`, 'success');
        refrescarPantallas();
        await encRecargar();
      } catch (err) {
        console.error('[Encuadre] ajuste:', err);
        mostrarToast(`El saldo se ajustó localmente pero no se pudo registrar en Supabase: ${err.message || err}`, 'error');
      }
    }

    // ---------- Ajuste de ganancia a Terminal Yastás (incremental, un AJUSTE_DE_SALDO por ejecución) ----------
    // Se firma con el PIN del cajero, igual que cualquier operación de la caja (abrirPINModal → nombre real).
    function aplicarGananciaTerminal() {
      const fecha = encState.fecha;
      const delta = Math.round(((encState.sumGan || 0) - (encState.acumulado || 0)) * 100) / 100;
      if (!(delta > 0)) { mostrarToast('No hay ganancia pendiente de aplicar.', 'info'); return; }
      if (!supabaseClient) { mostrarToast('Sin conexión a Supabase: el ajuste no se puede registrar.', 'error'); return; }
      const desgloseTxt = Object.entries(encState.desglose || {}).map(([k, v]) => `${k} +${fmt.format(v)}`).join(' · ');
      abrirPINModal(`Confirmación de AJUSTE +${fmt.format(delta)} · Encuadre Yastás`, (opName) => encEjecutarAjusteGanancia(opName, delta, desgloseTxt, fecha));
    }

    async function encEjecutarAjusteGanancia(operador, delta, desgloseTxt, fecha) {
      const btn = document.getElementById('enc-btn-ajustar'); if (btn) btn.disabled = true;
      try {
        const balances = DB.get('balances', {});
        const antes = balances.yastasTerminal || 0;
        balances.yastasTerminal = Math.round((antes + delta) * 100) / 100;
        DB.set('balances', balances);
        registrarMovimientoBitacora(operador, 'AJUSTE_DE_SALDO', 0,
          `Encuadre Yastás ${fecha}: ganancia +${fmt.format(delta)} (${desgloseTxt}). Terminal Yastás: ${fmt.format(antes)} -> ${fmt.format(balances.yastasTerminal)}. Acumulado del día: ${fmt.format((encState.acumulado || 0) + delta)}.`);
        const logId = String(((DB.get('logs', []) || [])[0] || {}).id || Date.now());
        const prev = await encCargarAcumuladoAjuste(fecha);
        const { error } = await supabaseClient.from('yastas_encuadre_ajustes').upsert({
          fecha, concepto: 'ganancia_terminal', monto: Math.round((prev.monto + delta) * 100) / 100, veces: (prev.veces || 0) + 1,
          detalle: desgloseTxt, operador, log_ids: [...(prev.log_ids || []), logId], aplicado_en: new Date().toISOString(),
        }, { onConflict: 'fecha,concepto' });
        if (error) throw error;
        mostrarToast(`Terminal Yastás ajustada +${fmt.format(delta)} por ${operador}. Registrado en bitácora.`, 'success');
        refrescarPantallas();
        await encRecargar();
      } catch (err) {
        console.error('[Encuadre] ajuste:', err);
        mostrarToast(`El saldo se ajustó localmente pero no se pudo registrar el acumulado en Supabase: ${err.message || err}`, 'error');
        if (btn) btn.disabled = false;
      }
    }

    // === ENCUADRE MELI (conciliación diaria: transferencias que detecta Mercado Pago vs. lo que registra la caja) ===
    // El cruce es de solo lectura. La única escritura es el cuadre de saldo (al final), con PIN y AJUSTE_MELI en bitácora.
    // Fuentes (API de Mercado Pago) y su equivalencia en la bitácora:
    //   - payments/search: "Ingreso Express" (envío desde la cuenta) ↔ caja: MELI "Tienda Express" ingreso
    //   - payments/search: venta presencial con el Point             ↔ caja: MELI "Venta Negocio (Terminal)"
    //   - payments/search: fondeo a la cuenta por CLABE / banco      ↔ caja: AJUSTE_MELI con motivo "Depósito"
    //   - merchant_orders: payout "cashout" (Retiro Express)         ↔ caja: MELI "Tienda Express" salida
    // Los retiros digitales (a banco) y las correcciones manuales no tienen contraparte en la API: se listan aparte.
    // Los cashbacks (~$6) son ganancia y las compras con tarjeta no se cruzan.
    const ENCM_VENTANA_MIN = 15, ENCM_VENTANA_ERR = 120, ENCM_TOPE_GANANCIA = 20;
    const ENCM_ETIQ = { INGRESO_EXPRESS: 'Ingreso Express', RETIRO_EXPRESS: 'Retiro Express', VENTA_NEGOCIO: 'Venta Negocio (Point)', FONDEO: 'Fondeo a la cuenta', TRANSFERENCIA: 'Transferencia' };
    const encmState = { fecha: null, mp: [], infoMP: [], caja: [], salidasCaja: [], ajustesCaja: [], pares: [], errorApi: null, filtro: 'all', busqueda: '', filtroCajero: '', cargando: false, timer: null };
    const encmEl = (id) => document.getElementById(id);
    const encmP2 = (x) => String(x).padStart(2, '0');
    function encmFechaLocal(d) { return `${d.getFullYear()}-${encmP2(d.getMonth() + 1)}-${encmP2(d.getDate())}`; }
    function encmHoraLocal(d) { return `${encmP2(d.getHours())}:${encmP2(d.getMinutes())}:${encmP2(d.getSeconds())}`; }
    // Sentido del efectivo en caja: un retiro saca billetes, lo demás los mete. Una "Transferencia" sin concepto puede ser cualquiera.
    function encmSentido(tipo) { return tipo === 'RETIRO_EXPRESS' ? 'retiro' : (tipo === 'TRANSFERENCIA' ? null : 'ingreso'); }
    function encmMismoSentido(a, b) { const x = encmSentido(a.tipo), y = encmSentido(b.tipo); return !x || !y || x === y; }
    function encmFirmado(op) { return encmSentido(op.tipo) === 'retiro' ? -op.monto : op.monto; }

    // ---------- Datos: Mercado Pago ----------
    async function encmCargarPagosMP(fecha) {
      // Día local completo (el navegador está en hora de México; la API entiende ISO con Z).
      const ini = new Date(`${fecha}T00:00:00`), fin = new Date(`${fecha}T23:59:59.999`);
      const out = []; let offset = 0, total = Infinity;
      while (offset < total && offset < 500) {
        const res = await meliApiFetch('pagos', { range: 'date_created', begin_date: ini.toISOString(), end_date: fin.toISOString(), sort: 'date_created', criteria: 'asc', limit: '100', offset: String(offset) });
        if (!res.ok) { const e = new Error(`HTTP ${res.status}`); e.status = res.status; throw e; }
        const data = await res.json();
        total = (data.paging && data.paging.total) || 0;
        const lote = Array.isArray(data.results) ? data.results : [];
        out.push(...lote);
        if (!lote.length) break;
        offset += lote.length;
      }
      return out;
    }

    // Retiros de Tienda Express: payouts "cashout" dentro de merchant_orders. Ese endpoint ignora los filtros de fecha
    // y su orden cambia entre páginas, así que se leen todas las órdenes (máx. 50 por página) y el día se filtra aquí.
    async function encmCargarRetirosMP(fecha) {
      const ordenes = new Map(); let offset = 0, total = Infinity;
      while (offset < total && offset < 1000) {
        const res = await meliApiFetch('ordenes', { limit: '50', offset: String(offset) });
        if (!res.ok) { const e = new Error(`HTTP ${res.status}`); e.status = res.status; throw e; }
        const data = await res.json();
        total = data.total || 0;
        const lote = Array.isArray(data.elements) ? data.elements : [];
        lote.forEach((o) => ordenes.set(o.id, o));
        if (!lote.length) break;
        offset += lote.length;
      }
      const out = [];
      ordenes.forEach((o) => (o.payouts || []).forEach((p) => {
        if (p.type !== 'cashout' || !p.date_created) return;
        const d = new Date(p.date_created);
        if (!isNaN(d.getTime()) && encmFechaLocal(d) === fecha) out.push(p);
      }));
      return out;
    }

    // ---------- Normalización: Mercado Pago ----------
    function encmOpsMP(pagos, retiros = []) {
      const ops = [], info = [];
      pagos.forEach((p) => {
        if (!p || !p.id || !p.date_created) return;
        const d = new Date(p.date_created); if (isNaN(d.getTime())) return;
        const hora = encmHoraLocal(d);
        const monto = Math.round((parseFloat(p.transaction_amount) || 0) * 100) / 100;
        const neto = Math.round((parseFloat((p.transaction_details || {}).net_received_amount) || monto) * 100) / 100;
        const desc = String(p.description || '');
        const poi = (p.point_of_interaction && p.point_of_interaction.type) || '';
        const base = { id: 'm' + p.id, idPago: String(p.id), fuente: 'mp', hora, t: encSeg(hora), monto, neto, descripcion: desc, op: p.operation_type, sale: !p.collector_id };
        if (p.status !== 'approved') { info.push({ ...base, tipo: 'OTRO', why: `Pago ${p.status}${p.status_detail ? ` (${p.status_detail})` : ''} — no movió dinero` }); return; }
        if (!['money_transfer', 'pos_payment', 'account_fund'].includes(p.operation_type)) { info.push({ ...base, tipo: 'OTRO', why: `Pago de tipo "${p.operation_type}" (compra o cobro ajeno a Tienda Express): no se cruza` }); return; }
        const esGanancia = poi === 'CASHBACKS' || /ganancia|cashback|recompensa/i.test(desc)
          || ((p.accounts_info && p.accounts_info.type === 'cashbacks') && monto <= ENCM_TOPE_GANANCIA);
        if (esGanancia) { info.push({ ...base, tipo: 'GANANCIA', why: 'Ganancia / cashback acreditado por Mercado Pago' }); return; }
        let tipo;
        if (p.operation_type === 'account_fund') tipo = 'FONDEO';
        else if (p.operation_type === 'pos_payment' || poi === 'POINT') tipo = 'VENTA_NEGOCIO';
        else if (/ingreso express/i.test(desc) || /^mlm_incoming/i.test(p.external_reference || '')) tipo = 'INGRESO_EXPRESS';
        else tipo = 'TRANSFERENCIA';
        ops.push({ ...base, tipo });
      });
      retiros.forEach((r) => {
        const d = new Date(r.date_created); if (isNaN(d.getTime())) return;
        const hora = encmHoraLocal(d);
        const monto = Math.round((parseFloat(r.total_amount ?? r.amount) || 0) * 100) / 100;
        const base = { id: 'r' + r.id, idPago: String(r.id), fuente: 'mp', hora, t: encSeg(hora), monto, neto: monto, descripcion: 'Retiro Express', op: 'cashout' };
        if (r.status !== 'approved') { info.push({ ...base, tipo: 'OTRO', why: `Retiro ${r.status}${r.status_detail ? ` (${r.status_detail})` : ''} — no movió dinero` }); return; }
        ops.push({ ...base, tipo: 'RETIRO_EXPRESS' });
      });
      return { ops, info };
    }

    // ---------- Normalización: caja ----------
    function encmOpsCaja(logs) {
      const ops = [], salidas = [], ajustes = [];
      logs.forEach((l) => {
        const cat = (l.category || '').toUpperCase();
        if ((cat !== 'MELI' && cat !== 'AJUSTE_MELI') || !l.amount) return;
        const base = { fuente: 'caja', id: 'c' + l.id, hora: l.hora, t: encSeg(l.hora), operator: l.operator, details: l.details, category: l.category, logId: l.id, monto: Math.abs(l.amount), signed: l.amount, corregido: !!(l.extraData && l.extraData.corregido_admin) };
        if (cat === 'MELI') {
          if (l.amount > 0) ops.push({ ...base, tipo: /venta negocio/i.test(l.details) ? 'VENTA_NEGOCIO' : 'INGRESO_EXPRESS' });
          else ops.push({ ...base, tipo: 'RETIRO_EXPRESS' });
          return;
        }
        const hist = (l.extraData && l.extraData.meliHistorial) || {};
        const motivo = hist.motivo || (/dep[oó]sito/i.test(l.details) ? 'Depósito' : /retiro/i.test(l.details) ? 'Retiro' : 'Corrección');
        if (motivo === 'Depósito' && l.amount > 0) ops.push({ ...base, tipo: 'FONDEO' });
        else if (motivo === 'Retiro') salidas.push({ ...base, motivo: 'Retiro digital' });
        else ajustes.push({ ...base, motivo: motivo === 'Comisión' ? 'Comisión Point (automática)' : motivo });
      });
      return { ops, salidas, ajustes };
    }

    // ---------- Motor de cruce ----------
    function encuadrarMeli(mp, caja) {
      const libresP = new Set(mp.map((p) => p.id)), libresC = new Set(caja.map((c) => c.id));
      const pares = [];
      const orfP = () => mp.filter((p) => libresP.has(p.id));
      const orfC = () => caja.filter((c) => libresC.has(c.id));
      const correrPaso = (paso, estado, label, cond, ventana) => {
        const cands = [];
        orfP().forEach((p) => orfC().forEach((c) => {
          const dt = Math.abs(c.t - p.t) / 60;
          if (dt <= ventana && cond(p, c)) cands.push({ p, c, dt });
        }));
        cands.sort((a, b) => a.dt - b.dt);
        cands.forEach(({ p, c, dt }) => {
          if (!libresP.has(p.id) || !libresC.has(c.id)) return;
          libresP.delete(p.id); libresC.delete(c.id);
          pares.push({ p, c, paso, estado, label, dt });
        });
      };
      const marcarError = (p, c, h) => { if (p) libresP.delete(p.id); if (c) libresC.delete(c.id); pares.push({ p, c, paso: 'error', estado: 'bad', label: 'Posible error de captura', hipotesis: h }); };
      const erroresMonto = (ventana) => {
        const cand = [];
        orfP().forEach((p) => orfC().forEach((c) => {
          const dt = Math.abs(c.t - p.t) / 60; if (dt > ventana) return;
          if (encmMismoSentido(p, c)) { const hm = encHipotesisMonto(p.monto, c.monto); if (hm) cand.push({ p, c, dt, prio: 1, h: hm }); }
          else if (p.monto === c.monto) cand.push({ p, c, dt, prio: 2, h: { tipo: 'sentido', texto: `en caja se capturó como ${ENCM_ETIQ[c.tipo].toLowerCase()} y en Mercado Pago fue ${ENCM_ETIQ[p.tipo].toLowerCase()}`, correcto: p.monto } });
        }));
        cand.sort((a, b) => a.prio - b.prio || a.dt - b.dt);
        cand.forEach(({ p, c, h }) => { if (libresP.has(p.id) && libresC.has(c.id)) marcarError(p, c, h); });
      };

      // Orden: exacto → tipo distinto → error cercano (≤10 min) → otra hora → error lejano.
      correrPaso('exacto', 'good', 'Cuadra exacto', (p, c) => p.tipo === c.tipo && p.monto === c.monto, ENCM_VENTANA_MIN);
      correrPaso('tipo', 'warn', 'Tipo distinto', (p, c) => p.tipo !== c.tipo && p.monto === c.monto && encmMismoSentido(p, c), ENCM_VENTANA_MIN);
      erroresMonto(10);
      correrPaso('hora', 'warn', 'Otra hora', (p, c) => p.monto === c.monto && encmMismoSentido(p, c), 24 * 60);
      erroresMonto(ENCM_VENTANA_ERR);

      // Dos en una: un huérfano de un lado = suma de dos del otro lado, cerca en hora.
      const buscarSuma = (uno, lista) => {
        const cerca = lista.filter((x) => encmMismoSentido(x, uno) && Math.abs(x.t - uno.t) / 60 <= ENCM_VENTANA_ERR);
        for (let i = 0; i < cerca.length; i++) for (let j = i + 1; j < cerca.length; j++) {
          if (+(cerca[i].monto + cerca[j].monto).toFixed(2) === uno.monto) return [cerca[i], cerca[j]];
        }
        return null;
      };
      orfP().forEach((p) => {
        const par = buscarSuma(p, orfC()); if (!par) return;
        const [c1, c2] = par;
        marcarError(p, { ...c1, monto: +(c1.monto + c2.monto).toFixed(2), details: `Capturada en dos partes: ${fmt.format(c1.monto)} (${c1.hora.slice(0, 5)}) + ${fmt.format(c2.monto)} (${c2.hora.slice(0, 5)})` },
          { tipo: 'suma', texto: 'en caja se capturó en dos partes lo que en Mercado Pago fue un solo movimiento', correcto: p.monto });
        libresC.delete(c2.id);
      });
      orfC().forEach((c) => {
        const par = buscarSuma(c, orfP()); if (!par) return;
        const [p1, p2] = par;
        marcarError({ ...p1, monto: +(p1.monto + p2.monto).toFixed(2), neto: +(p1.neto + p2.neto).toFixed(2), descripcion: `2 movimientos: ${fmt.format(p1.monto)} (${p1.hora.slice(0, 5)}) + ${fmt.format(p2.monto)} (${p2.hora.slice(0, 5)})` }, c,
          { tipo: 'suma', texto: 'en caja se capturó como una sola operación lo que en Mercado Pago fueron dos movimientos', separar: [p1.monto, p2.monto] });
        libresP.delete(p2.id);
      });
      // Capturado dos veces en caja
      orfC().forEach((c) => {
        const gemela = pares.find((x) => x.c && x.p && x.c.id !== c.id && x.c.tipo === c.tipo && x.c.monto === c.monto && Math.abs(x.c.t - c.t) / 60 <= 30);
        if (gemela) marcarError(null, c, { tipo: 'duplicado', texto: `ya está registrada a las ${gemela.c.hora.slice(0, 5)} (${gemela.c.operator}); parece capturada dos veces`, correcto: 0 });
      });

      mp.forEach((p) => { if (libresP.has(p.id)) pares.push({ p, c: null, paso: 'solo-mp', estado: 'bad', label: 'No registrado en caja' }); });
      caja.forEach((c) => { if (libresC.has(c.id)) pares.push({ p: null, c, paso: 'solo-caja', estado: 'bad', label: 'No existe en Mercado Pago' }); });
      pares.sort((a, b) => ((a.p || a.c).t) - ((b.p || b.c).t));
      return pares;
    }

    // ---------- Abrir / cerrar / recargar ----------
    async function abrirModalEncuadreMeli(fecha) {
      encmState.fecha = fecha || encHoy();
      encmState.filtro = 'all'; encmState.busqueda = ''; encmState.filtroCajero = '';
      const modal = encmEl('modal-encuadre-meli'); if (!modal) return;
      const panel = encmEl('encm-panel');
      if (panel && !panel.dataset.temaFijado) panel.setAttribute('data-enc-theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');
      const btnTema = encmEl('encm-btn-tema');
      if (btnTema && panel) btnTema.textContent = panel.getAttribute('data-enc-theme') === 'dark' ? '☀️ Modo Claro' : '🌙 Modo Oscuro';
      const inp = encmEl('encm-fecha'); if (inp) { inp.value = encmState.fecha; inp.max = encHoy(); }
      const buscar = encmEl('encm-buscar'); if (buscar) buscar.value = '';
      modal.classList.remove('hidden');
      if (window.lucide) lucide.createIcons();
      // Mientras la pantalla esté abierta y se vea el día de hoy, se refresca sola cada 2 minutos.
      if (encmState.timer) clearInterval(encmState.timer);
      encmState.timer = setInterval(() => { if (encmState.fecha === encHoy()) encmRecargar(true); }, 120000);
      await encmRecargar();
    }
    function cerrarModalEncuadreMeli() {
      const modal = encmEl('modal-encuadre-meli'); if (modal) modal.classList.add('hidden');
      if (encmState.timer) { clearInterval(encmState.timer); encmState.timer = null; }
    }
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const modal = encmEl('modal-encuadre-meli');
      if (!modal || modal.classList.contains('hidden')) return;
      const reglas = encmEl('encm-reglas');
      if (reglas && reglas.open) reglas.close(); else cerrarModalEncuadreMeli();
    });
    async function cambiarFechaEncuadreMeli(fecha) {
      if (!fecha) return;
      encmState.fecha = fecha; encmState.filtro = 'all'; encmState.filtroCajero = '';
      await encmRecargar();
    }
    function alternarTemaEncuadreMeli() {
      const panel = encmEl('encm-panel'); if (!panel) return;
      const nuevo = panel.getAttribute('data-enc-theme') === 'dark' ? 'light' : 'dark';
      panel.setAttribute('data-enc-theme', nuevo); panel.dataset.temaFijado = '1';
      const btn = encmEl('encm-btn-tema'); if (btn) btn.textContent = nuevo === 'dark' ? '☀️ Modo Claro' : '🌙 Modo Oscuro';
    }
    function filtrarEncuadreMeliPorTexto(q) { encmState.busqueda = q || ''; encmRenderTabla(); }
    function filtrarEncuadreMeliPorCajero(nombre) {
      encmState.filtroCajero = encmState.filtroCajero === nombre ? '' : (nombre || '');
      const sel = encmEl('encm-filtro-cajero'); if (sel) sel.value = encmState.filtroCajero;
      encmRenderTabla();
    }
    function filtrarEncuadreMeli(clave) {
      encmState.filtro = clave;
      document.querySelectorAll('#encm-kpis .enc-kpi[data-filtro]').forEach((b) => b.classList.toggle('active', b.dataset.filtro === clave));
      const lbl = encmEl('encm-filtro-activo'); if (lbl) lbl.textContent = `Mostrando: ${ENCM_FILTROS[clave] || 'Todo'}`;
      encmRenderTabla();
    }
    const ENCM_FILTROS = { all: 'Todas las operaciones', warn: 'Por revisar', error: 'Errores de captura', huerfano: 'Sin pareja', good: 'Cuadran exacto' };

    async function encmRecargar(silencioso = false) {
      if (encmState.cargando) return;
      encmState.cargando = true;
      const btn = encmEl('encm-btn-actualizar');
      if (btn) { btn.disabled = true; btn.innerHTML = '<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> Consultando Mercado Pago…'; if (window.lucide) lucide.createIcons(); }
      const fecha = encmState.fecha;
      const txt = encmEl('encm-fecha-texto');
      if (txt) { const f = new Date(fecha + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); txt.textContent = f.charAt(0).toUpperCase() + f.slice(1); }
      try {
        // Antes de comparar, que el sistema sume las ganancias nuevas (mismo proceso que corre cada 3 minutos).
        if (fecha === encHoy() && typeof consultarGananciasMeliApi === 'function') await consultarGananciasMeliApi(true);
        let pagos = [], retiros = [];
        encmState.errorApi = null;
        try { [pagos, retiros] = await Promise.all([encmCargarPagosMP(fecha), encmCargarRetirosMP(fecha)]); }
        catch (err) {
          console.error('[Encuadre Meli] API Mercado Pago:', err);
          encmState.errorApi = !navigator.onLine ? 'Sin conexión a internet.'
            : err.status === 401 ? 'La clave de acceso a Mercado Pago de este equipo no es válida. Recarga la página y vuelve a escribirla.'
            : err.status === 500 ? 'El acceso a Mercado Pago no está configurado en el servidor (faltan MP_ACCESS_TOKEN / MP_PROXY_KEY en Vercel).'
            : err.status === 502 ? 'Mercado Pago rechazó la consulta del servidor (token vencido o sin permisos).'
            : err.status === 404 ? 'No se encontró el servicio /api/mp (en local se necesita "vercel dev").'
            : err.status ? `Mercado Pago respondió con error ${err.status}.` : 'No se pudo conectar con Mercado Pago.';
        }
        const cajaLogs = encCargarCajaDelDia(fecha);
        const { ops, info } = encmOpsMP(pagos, retiros);
        const cj = encmOpsCaja(cajaLogs);
        Object.assign(encmState, { mp: ops, infoMP: info, caja: cj.ops, salidasCaja: cj.salidas, ajustesCaja: cj.ajustes, hayCajaDelDia: cajaLogs.length > 0 });
        encmState.pares = encuadrarMeli(ops, cj.ops);
        const sinc = encmEl('encm-sinc-texto');
        if (sinc) { const a = new Date(); sinc.textContent = `· Sincronizado ${String(a.getHours()).padStart(2, '0')}:${String(a.getMinutes()).padStart(2, '0')} hrs`; }
        encmRender();
      } finally {
        encmState.cargando = false;
        if (btn) { btn.disabled = false; btn.innerHTML = '<i data-lucide="refresh-cw" class="w-4 h-4"></i> Actualizar'; if (window.lucide) lucide.createIcons(); }
      }
    }

    // ---------- Render ----------
    function encmDurar(min) { const m = Math.round(min); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; }

    function encmRender() {
      encmRenderCuadre();
      const { pares, mp, caja, infoMP, salidasCaja, ajustesCaja, fecha, errorApi } = encmState;
      const sinDatos = encmEl('encm-sin-datos'), contenido = encmEl('encm-contenido');
      if (errorApi) {
        sinDatos.classList.remove('hidden'); contenido.classList.add('hidden');
        sinDatos.innerHTML = `<div style="font-size:2.2em">🔌</div><div class="mt-2"><b>No se pudo leer Mercado Pago</b></div><div class="mt-1 text-[0.9em]" style="color:var(--enc-ink2)">${encEsc(errorApi)}</div>`;
        return;
      }
      if (!mp.length && !caja.length && !infoMP.length && !salidasCaja.length && !ajustesCaja.length) {
        sinDatos.classList.remove('hidden'); contenido.classList.add('hidden');
        sinDatos.innerHTML = `<div style="font-size:2.2em">📭</div><div class="mt-2">No hay movimientos en Mercado Pago ni registros Meli en la caja el <b>${encEsc(fecha)}</b>.</div>`;
        return;
      }
      sinDatos.classList.add('hidden'); contenido.classList.remove('hidden');

      const cuenta = (paso) => pares.filter((x) => x.paso === paso).length;
      const nCuadra = cuenta('exacto'), nHora = cuenta('hora'), nTipo = cuenta('tipo'), nError = cuenta('error'), nSoloMP = cuenta('solo-mp'), nSoloCaja = cuenta('solo-caja');
      const suma = (arr) => Math.round(arr.reduce((s, x) => s + x, 0) * 100) / 100;
      const sumSoloMP = suma(pares.filter((x) => x.paso === 'solo-mp').map((x) => x.p.monto));
      const sumSoloCaja = suma(pares.filter((x) => x.paso === 'solo-caja').map((x) => x.c.monto));
      const totMP = suma(mp.map(encmFirmado)), totCaja = suma(caja.map(encmFirmado));
      const nWarn = nHora + nTipo, problemas = nError + nSoloMP + nSoloCaja;

      const hero = encmEl('encm-hero'), ico = encmEl('encm-hero-ico'), tit = encmEl('encm-hero-titulo'), desc = encmEl('encm-hero-desc');
      if (problemas === 0 && nWarn === 0) {
        hero.className = 'enc-hero good'; ico.textContent = '✅';
        if (!pares.length) { tit.textContent = 'Sin transferencias por cruzar'; desc.textContent = 'No hubo ingresos, retiros, ventas ni fondeos en Mercado Pago, y la caja no registró ninguno.'; }
        else { tit.textContent = '¡Todo cuadra con Mercado Pago!'; desc.textContent = `Los ${pares.length} movimientos que detectó Mercado Pago (${fmt.format(totMP)}) coinciden con lo registrado en la caja.`; }
      } else if (problemas === 0) {
        hero.className = 'enc-hero'; ico.textContent = '🕒'; tit.textContent = `Todo está registrado, con ${nWarn} ${nWarn === 1 ? 'detalle' : 'detalles'} por revisar`;
        desc.textContent = `${nCuadra} cuadran exacto${nHora ? `; ${nHora} se capturaron a otra hora` : ''}${nTipo ? `; ${nTipo} con tipo de operación distinto` : ''}. Los montos sí coinciden.`;
      } else {
        hero.className = 'enc-hero bad'; ico.textContent = '⚠️';
        tit.textContent = `Inconsistencia: ${problemas} ${problemas === 1 ? 'operación necesita' : 'operaciones necesitan'} revisión`;
        const partes = [];
        if (nSoloMP) partes.push(`<b>${nSoloMP}</b> movimiento${nSoloMP === 1 ? '' : 's'} que detectó Mercado Pago y <b>nadie registró en la caja</b> (${fmt.format(sumSoloMP)})`);
        if (nSoloCaja) partes.push(`<b>${nSoloCaja}</b> registro${nSoloCaja === 1 ? '' : 's'} de la caja que <b>no existe${nSoloCaja === 1 ? '' : 'n'} en Mercado Pago</b> (${fmt.format(sumSoloCaja)})`);
        if (nError) partes.push(`<b>${nError}</b> con posible error de captura`);
        desc.innerHTML = `${partes.join('; ')}. ${nCuadra} sí cuadran.`;
      }

      const kpis = [
        { key: 'all', cls: 'accent', label: 'Ver todo', n: pares.length, sub: 'Todas las operaciones' },
        { key: 'warn', cls: 'warn', label: 'Por revisar', n: nWarn, sub: `${nHora} otra hora · ${nTipo} tipo distinto` },
        { key: 'error', cls: 'bad', label: 'Errores de captura', n: nError, sub: nError ? 'Con corrección sugerida' : 'Ninguno detectado' },
        { key: 'huerfano', cls: 'bad', label: 'Sin pareja', n: nSoloMP + nSoloCaja, sub: `${nSoloMP} Mercado Pago · ${nSoloCaja} caja` },
        { key: 'good', cls: 'good', label: 'Cuadran exacto', n: nCuadra, sub: 'Monto y hora OK' },
      ];
      const dif = Math.round((totCaja - totMP) * 100) / 100;
      encmEl('encm-kpis').innerHTML = kpis.map((k) => `
        <button type="button" class="enc-kpi ${k.cls} ${encmState.filtro === k.key ? 'active' : ''}" data-filtro="${k.key}" onclick="filtrarEncuadreMeli('${k.key}')">
          <span class="lbl">${k.label}</span><span class="n enc-mono">${k.n}</span><span class="sub">${encEsc(k.sub)}</span>
        </button>`).join('') + `
        <div class="enc-kpi ${dif === 0 ? 'good' : 'bad'}" style="cursor:default">
          <span class="lbl">Diferencia neta</span><span class="n enc-mono" style="font-size:1.5em">${dif > 0 ? '+' : ''}${fmt.format(dif)}</span><span class="sub">Caja ${fmt.format(totCaja)} · MP ${fmt.format(totMP)}</span>
        </div>`;
      const lbl = encmEl('encm-filtro-activo'); if (lbl) lbl.textContent = `Mostrando: ${ENCM_FILTROS[encmState.filtro] || 'Todo'}`;

      const avisoCaja = encmEl('encm-aviso-caja');
      if (avisoCaja) {
        avisoCaja.classList.toggle('hidden', encmState.hayCajaDelDia);
        avisoCaja.textContent = '⚠️ No hay bitácora de caja de este día guardada en este equipo; el cruce puede salir incompleto (todo aparecería como "No registrado en caja").';
      }

      // Retiros digitales y correcciones manuales: no tienen contraparte en la API, se listan para revisión humana.
      const manuales = [...salidasCaja, ...ajustesCaja].sort((a, b) => a.t - b.t);
      const sumSal = suma(salidasCaja.map((x) => x.monto)), sumCorr = suma(ajustesCaja.map((x) => x.signed));
      encmEl('encm-man-conteo').textContent = `${manuales.length} registros`;
      encmEl('encm-man-resumen').innerHTML = manuales.length
        ? `Retiros digitales: <b>${fmt.format(sumSal)}</b> · Correcciones manuales netas: <b>${sumCorr > 0 ? '+' : ''}${fmt.format(sumCorr)}</b>`
        : 'Hoy no hubo retiros digitales ni correcciones manuales en Meli.';
      encmEl('encm-man-lista').innerHTML = manuales.length ? manuales.map((x) => `
        <div class="flex items-center gap-3 py-1.5 border-b" style="border-color:var(--enc-line)">
          <span class="enc-mono text-[0.85em] font-bold" style="color:var(--enc-ink2)">${encEsc(x.hora.slice(0, 5))}</span>
          <span class="flex-1"><span class="font-bold">${encEsc(x.motivo)}</span><span class="block text-[0.8em] font-semibold" style="color:var(--enc-ink2)">${encEsc(x.operator)} · ${encEsc(String(x.details || '').slice(0, 90))}</span></span>
          <span class="enc-mono font-bold" style="color:${x.signed < 0 ? 'var(--enc-bad)' : 'var(--enc-good)'}">${x.signed > 0 ? '+' : '−'}${fmt.format(x.monto)}</span>
        </div>`).join('') : '<div class="enc-empty">Ninguno.</div>';

      // Ganancias (cashbacks) y pagos no aprobados de Mercado Pago.
      const balGan = DB.get('balances', {}) || {};
      const procesados = new Set((balGan.meliProcessedIds || []).map(String));
      const ganancias = infoMP.filter((x) => x.tipo === 'GANANCIA');
      const estadoGanancia = (x) => {
        if (!procesados.has(x.idPago)) return ' · ⏳ aún no sumada a la terminal';
        const pend = meliGananciaPendiente(balGan, x.idPago, x.monto);
        return pend ? ` · ⏳ Mercado Pago la ajustó: falta sumar ${pend > 0 ? '+' : '−'}${fmt.format(Math.abs(pend))}` : ' · ✅ ya sumada a la terminal';
      };
      encmEl('encm-inf-conteo').textContent = `${infoMP.length} movimientos`;
      encmEl('encm-inf-resumen').innerHTML = ganancias.length
        ? `Ganancias del día en Mercado Pago: <b>${fmt.format(suma(ganancias.map((x) => x.monto)))}</b> (${ganancias.length}). No se cruzan con la caja.`
        : 'Sin ganancias ni movimientos descartados este día.';
      encmEl('encm-inf-lista').innerHTML = infoMP.length ? infoMP.map((x) => `
        <div class="flex items-center gap-3 py-1.5 border-b" style="border-color:var(--enc-line)">
          <span class="enc-mono text-[0.85em] font-bold" style="color:var(--enc-ink2)">${encEsc(x.hora.slice(0, 5))}</span>
          <span class="flex-1"><span class="font-bold">${encEsc(x.descripcion || x.why)}</span><span class="block text-[0.8em] font-semibold" style="color:var(--enc-ink2)">${encEsc(x.why)}${x.tipo === 'GANANCIA' ? estadoGanancia(x) : ''}</span></span>
          <span class="enc-mono font-bold">${fmt.format(x.monto)}</span>
        </div>`).join('') : '<div class="enc-empty">Ninguno.</div>';

      const selCaj = encmEl('encm-filtro-cajero');
      if (selCaj) {
        const cajeros = [...new Set(pares.map((x) => x.c ? x.c.operator : 'Mercado Pago').filter(Boolean))].sort();
        const cur = encmState.filtroCajero || '';
        selCaj.innerHTML = `<option value="">👤 Todos (${cajeros.length})</option>` + cajeros.map((c) => `<option value="${encEsc(c)}" ${cur === c ? 'selected' : ''}>👤 ${encEsc(c)}</option>`).join('');
      }
      encmRenderTabla();
    }

    function encmRenderTabla() {
      const { pares, filtro, busqueda, filtroCajero, ajustesCaja } = encmState;
      const tbody = encmEl('encm-tabla'), vacia = encmEl('encm-tabla-vacia'), conteo = encmEl('encm-conteo');
      const q = (busqueda || '').trim().toLowerCase();
      const filtradas = pares.filter((x) => {
        if (filtro === 'warn' && !['hora', 'tipo'].includes(x.paso)) return false;
        if (filtro === 'error' && x.paso !== 'error') return false;
        if (filtro === 'huerfano' && x.paso !== 'solo-mp' && x.paso !== 'solo-caja') return false;
        if (filtro === 'good' && x.paso !== 'exacto') return false;
        if (filtroCajero && (x.c ? x.c.operator : 'Mercado Pago') !== filtroCajero) return false;
        if (q) {
          const t = [x.p && `${x.p.descripcion} ${ENCM_ETIQ[x.p.tipo]} ${x.p.monto} ${x.p.idPago}`, x.c && `${x.c.details} ${ENCM_ETIQ[x.c.tipo]} ${x.c.operator} ${x.c.monto}`].filter(Boolean).join(' ').toLowerCase();
          if (!t.includes(q)) return false;
        }
        return true;
      });
      if (conteo) conteo.textContent = `Mostrando ${filtradas.length} de ${pares.length} operaciones${filtroCajero ? ` [Cajero: ${filtroCajero}]` : ''}`;
      vacia.classList.toggle('hidden', filtradas.length > 0);
      tbody.innerHTML = filtradas.map((par) => {
        const { p, c, paso, hipotesis, dt } = par;
        const clase = paso === 'exacto' ? '' : (['hora', 'tipo'].includes(paso) ? 'enc-warn' : 'enc-bad');
        const quien = c ? c.operator : 'Mercado Pago';
        const col = encEstiloCajero(quien);
        const concepto = p ? `${ENCM_ETIQ[p.tipo]}${p.descripcion && !['INGRESO_EXPRESS', 'RETIRO_EXPRESS'].includes(p.tipo) ? ' · ' + p.descripcion : ''}` : (c.details || '—');
        const sub = p ? `ID ${p.idPago}` : `${ENCM_ETIQ[c.tipo]} en caja`;
        const signo = (op) => encmSentido(op.tipo) === 'retiro' ? '−' : '+';
        const pMonto = p ? `${signo(p)}${fmt.format(p.monto)}${p.neto !== p.monto ? `<div class="text-[0.75em] font-bold" style="color:var(--enc-ink2)">neto ${fmt.format(p.neto)}</div>` : ''}` : '—';
        const cMonto = c ? `${signo(c)}${fmt.format(c.monto)}` : '—';
        let res = '';
        if (paso === 'exacto') res = '<span class="enc-pill good">✅ Cuadra exacto</span>';
        else if (paso === 'hora') res = `<span class="enc-pill warn">🕒 Otra hora</span><div class="enc-note">misma cantidad, ${encmDurar(dt)} de diferencia</div>${p.tipo !== c.tipo ? `<div class="enc-note warn">MP: ${encEsc(ENCM_ETIQ[p.tipo])} · Caja: ${encEsc(ENCM_ETIQ[c.tipo])}</div>` : ''}`;
        else if (paso === 'tipo') res = `<span class="enc-pill warn">⚠️ Tipo distinto</span><div class="enc-note warn">MP: ${encEsc(ENCM_ETIQ[p.tipo])} · Caja: ${encEsc(ENCM_ETIQ[c.tipo])}</div>`;
        else if (paso === 'error') {
          const hp = hipotesis || {};
          res = `<span class="enc-pill bad">❌ Posible error de captura</span><div class="enc-note bad">${encEsc(hp.texto || '')}</div>${hp.correcto ? `<div class="enc-note">Debería ser <b>${fmt.format(hp.correcto)}</b></div>` : ''}${hp.separar ? `<div class="enc-note">Debería ser ${fmt.format(hp.separar[0])} + ${fmt.format(hp.separar[1])}</div>` : ''}`;
        } else if (paso === 'solo-mp') {
          const cubre = ajustesCaja.find((a) => a.signed > 0 && a.signed >= p.monto && a.signed - p.monto <= ENCM_TOPE_GANANCIA);
          res = `<span class="enc-pill bad">❌ Falta en caja</span><div class="enc-note bad">Mercado Pago lo detectó y nadie lo registró</div>${cubre ? `<div class="enc-note warn">Posiblemente cubierta con la corrección manual de +${fmt.format(cubre.signed)} (${encEsc(cubre.operator)}, ${encEsc(cubre.hora.slice(0, 5))}). Verifícalo.</div>` : ''}`;
        } else if (paso === 'solo-caja') {
          res = '<span class="enc-pill bad">❌ No está en Mercado Pago</span><div class="enc-note bad">Mercado Pago no tiene este movimiento</div>';
        }
        if (c && c.corregido) res += '<div class="enc-note">🔁 Corregida por administrador</div>';
        if (p && c && p.tipo === 'VENTA_NEGOCIO' && p.neto < p.monto) {
          const ya = ((DB.get('balances', {}) || {}).meliComisionIds || []).map(String).includes(p.idPago);
          res += `<div class="enc-note ${ya ? 'good' : 'warn'}">Comisión −${fmt.format(Math.round((p.monto - p.neto) * 100) / 100)} ${ya ? 'ya descontada del saldo' : 'pendiente de descontar'}</div>`;
        }
        return `<tr class="${clase}">
          <td><div onclick="filtrarEncuadreMeliPorCajero('${encEsc(quien)}')" title="Clic para ver solo movimientos de ${encEsc(quien)}" style="display:inline-flex;align-items:center;gap:7px;padding:3px 10px;border-radius:999px;background:${col.bg};border:1.5px solid ${col.border};cursor:pointer;user-select:none;"><span style="width:20px;height:20px;border-radius:50%;background:${col.dot};color:#ffffff;display:grid;place-items:center;font-size:0.75em;font-weight:900;flex:none;">${encEsc(String(quien).charAt(0).toUpperCase())}</span><span style="font-weight:800;font-size:0.9em;color:${col.text};white-space:nowrap;">${encEsc(quien)}</span></div></td>
          <td class="enc-op">${encEsc(concepto)}<small>${encEsc(sub)}</small></td>
          <td class="enc-amt ${p && encmSentido(p.tipo) === 'retiro' ? 'out' : 'in'} enc-mono"><div>${pMonto}</div><div class="text-[0.78em] font-bold" style="color:var(--enc-accent); opacity:0.9">🕒 ${encEsc(p ? p.hora : '—')}</div></td>
          <td class="enc-amt ${c && encmSentido(c.tipo) === 'retiro' ? 'out' : 'in'} enc-mono"><div>${cMonto}</div><div class="text-[0.78em] font-bold" style="color:var(--enc-ink2)">🕒 ${encEsc(c ? c.hora : '—')}</div></td>
          <td style="text-align:center">${res}</td>
        </tr>`;
      }).join('');
    }

    // ---------- Cuadre de saldo: app de Mercado Pago vs. saldo del sistema (balances.meli) ----------
    // La API no expone el saldo (403), así que lo captura la cajera. La diferencia se explica con los movimientos del día:
    // efecto de cada uno en la cuenta real menos el efecto que la caja le dio a balances.meli. Lo que no se explica
    // viene de días anteriores o de operaciones sin rastro en la API (p. ej. retiros digitales).
    function encmEfectoMP(p) {
      if (p.tipo === 'RETIRO_EXPRESS') return p.monto;
      if (p.tipo === 'INGRESO_EXPRESS') return -p.monto;
      if (p.tipo === 'TRANSFERENCIA') return p.sale ? -p.monto : p.monto;
      return p.neto; // venta con Point (llega neta de comisión) y fondeo
    }
    function encmEfectoCaja(c) { return c.tipo === 'INGRESO_EXPRESS' ? -c.monto : c.monto; }
    const ENCM_GRUPOS_SALDO = {
      faltan: 'Movimientos de Mercado Pago sin registrar en caja',
      sobran: 'Registros de caja que Mercado Pago no tiene',
      errores: 'Errores de captura (monto o sentido)',
      parejas: 'Diferencias en operaciones que sí cuadran (comisión Point, tipo distinto)',
      ganancias: 'Ganancias de Mercado Pago aún no sumadas a la terminal',
    };

    function encmDesgloseSaldo() {
      const r2 = (n) => Math.round(n * 100) / 100;
      const grupos = {};
      const sumar = (clave, monto) => { if (monto) grupos[clave] = r2((grupos[clave] || 0) + monto); };
      const comisionAplicada = new Set(((DB.get('balances', {}) || {}).meliComisionIds || []).map(String));
      encmState.pares.forEach((x) => {
        // Si la comisión de esa venta Point ya se descontó automáticamente, el sistema ya refleja el neto.
        const yaDescontada = x.p && x.c && x.p.tipo === 'VENTA_NEGOCIO' && comisionAplicada.has(x.p.idPago) ? r2(x.p.monto - x.p.neto) : 0;
        const efecto = r2((x.p ? encmEfectoMP(x.p) : 0) - (x.c ? encmEfectoCaja(x.c) : 0) + yaDescontada);
        sumar(x.paso === 'solo-mp' ? 'faltan' : x.paso === 'solo-caja' ? 'sobran' : x.paso === 'error' ? 'errores' : 'parejas', efecto);
      });
      const balGan = DB.get('balances', {}) || {};
      encmState.infoMP.filter((x) => x.tipo === 'GANANCIA').forEach((x) => sumar('ganancias', meliGananciaPendiente(balGan, x.idPago, x.monto)));
      const items = Object.keys(ENCM_GRUPOS_SALDO).filter((k) => grupos[k]).map((k) => ({ clave: k, label: ENCM_GRUPOS_SALDO[k], monto: grupos[k] }));
      return { items, explicado: r2(items.reduce((s, x) => s + x.monto, 0)) };
    }

    function encmRenderCuadre() {
      const card = encmEl('encm-cuadre'), inp = encmEl('encm-saldo-app'), res = encmEl('encm-cuadre-res');
      if (!card || !inp || !res) return;
      card.classList.toggle('hidden', !!encmState.errorApi);
      const esHoy = encmState.fecha === encHoy();
      inp.disabled = !esHoy;
      if (!esHoy) { res.innerHTML = '<div class="enc-callout">El cuadre de saldo solo se hace con el día de hoy: el saldo de la app es el de este momento.</div>'; return; }
      const r2 = (n) => Math.round(n * 100) / 100;
      const sg = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmt.format(Math.abs(n))}`;
      const sistema = r2((DB.get('balances', {}) || {}).meli || 0);
      const { items, explicado } = encmDesgloseSaldo();
      const esperado = r2(sistema + explicado);
      const valor = String(inp.value || '').trim(), app = parseFloat(valor);
      const capturado = valor !== '' && !isNaN(app) && app >= 0;
      const dif = capturado ? r2(app - sistema) : null, sinExp = capturado ? r2(dif - explicado) : null;
      const tile = (lbl, n, sub, estilo = '') => `<div class="enc-tile" style="${estilo}"><div class="lbl">${lbl}</div><div class="n enc-mono">${n}</div><div class="text-[0.8em] font-bold" style="color:var(--enc-ink2)">${sub}</div></div>`;
      const colorDif = dif === 0 ? 'var(--enc-good)' : 'var(--enc-bad)';
      let html = `<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
        ${tile('Saldo del sistema', fmt.format(sistema), 'Terminal Meli en la caja')}
        ${tile('Saldo esperado en la app', fmt.format(esperado), explicado ? `sistema ${sg(explicado)} por movimientos de hoy` : 'sin diferencias pendientes hoy')}
        ${capturado ? tile('Diferencia real', `<span style="color:${colorDif}">${sg(dif)}</span>`, `app ${fmt.format(app)} − sistema`) : tile('Diferencia real', '—', 'escribe el saldo de la app')}
      </div>`;
      if (items.length) {
        html += `<div class="text-[0.8em] font-black uppercase tracking-wider mb-1" style="color:var(--enc-ink2)">Explicado por movimientos de hoy</div>` + items.map((x) => `
          <div class="flex items-center gap-3 py-1.5 border-b" style="border-color:var(--enc-line)">
            <span class="flex-1 font-bold">${encEsc(x.label)}</span>
            <span class="enc-mono font-black" style="color:${x.monto < 0 ? 'var(--enc-bad)' : 'var(--enc-good)'}">${sg(x.monto)}</span>
          </div>`).join('');
      }
      if (capturado) {
        if (dif === 0) html += '<div class="enc-callout good mt-3">✅ El saldo del sistema coincide con la app de Mercado Pago. No hay nada que corregir.</div>';
        else {
          const { tope, desde } = encmTopeRendimiento(DB.get('balances', {}) || {});
          const rend = r2(Math.min(Math.max(sinExp, 0), tope)), resto = r2(sinExp - rend);
          if (sinExp === 0) html += `<div class="enc-callout good mt-3">✅ Toda la diferencia (${sg(dif)}) se explica con los movimientos de hoy. Revisa las filas en rojo antes de corregir.</div>`;
          if (rend) html += `<div class="enc-callout good mt-3">✅ ${sg(rend)} sin explicar caben en el rendimiento del fondo (hasta ${fmt.format(tope)} desde el ${encEsc(desde)}): se anotan en silencio, suben Terminal y Fondo Base y no mueven el Sobrante.</div>`;
          if (resto) html += `<div class="enc-callout ${Math.abs(resto) >= 1 ? 'bad' : 'warn'} mt-3">⚠️ Sin explicar: <b>${sg(resto)}</b>. Viene de días anteriores o de operaciones que la API no muestra (retiros digitales, movimientos fuera de la tienda). Investígalo antes de corregir.</div>`;
          html += `<div class="mt-3 flex flex-wrap items-center gap-3"><button type="button" class="enc-btn primary" onclick="encmAplicarCuadre()">🔧 Ajustar saldo del sistema a ${fmt.format(app)} (${sg(dif)})</button><span class="text-[0.8em] font-semibold" style="color:var(--enc-ink2)">Pide PIN. Ganancias y rendimiento se anotan sin renglón; el resto queda en la bitácora como corrección.</span></div>`;
        }
      }
      res.innerHTML = html;
    }

    // Rendimiento diario del fondo de Mercado Pago (~$1.70) que no aparece en la API: tope de lo que el cuadre puede anotar
    // en silencio, $5 por cada día desde el último rendimiento anotado (o desde que la caja lee la API).
    const MELI_RENDIMIENTO_TOPE_DIA = 5;
    const MELI_RENDIMIENTO_DESDE = '2026-10-26';
    function encmTopeRendimiento(balances) {
      const lista = (balances && balances.meliRendimientos) || [];
      const desde = lista.length ? lista[lista.length - 1].fecha : MELI_RENDIMIENTO_DESDE;
      const dias = Math.max(1, Math.round((new Date(`${encHoy()}T12:00:00`) - new Date(`${desde}T12:00:00`)) / 86400000));
      return { tope: MELI_RENDIMIENTO_TOPE_DIA * dias, desde };
    }

    function encmAplicarCuadre() {
      const app = Math.round(parseFloat(encmEl('encm-saldo-app').value) * 100) / 100;
      if (isNaN(app) || app < 0) { mostrarToast('Escribe el saldo que muestra la app de Mercado Pago.', 'error'); return; }
      if (encmState.fecha !== encHoy()) { mostrarToast('El cuadre de saldo solo se hace con el día de hoy.', 'error'); return; }
      const sistema = (DB.get('balances', {}) || {}).meli || 0;
      const delta = Math.round((app - sistema) * 100) / 100;
      if (!delta) { mostrarToast('El saldo ya coincide; no hay nada que corregir.', 'info'); return; }
      abrirPINModal(`Cuadre de saldo Meli: ${delta > 0 ? '+' : '−'}${fmt.format(Math.abs(delta))}`, (opName) => {
        const balances = DB.get('balances', {});
        const antes = Math.round((balances.meli || 0) * 100) / 100;
        const cambio = Math.round((app - antes) * 100) / 100;
        if (!cambio) { mostrarToast('El saldo ya coincide; no hay nada que corregir.', 'info'); return; }
        const r2 = (n) => Math.round(n * 100) / 100;
        const { items, explicado } = encmDesgloseSaldo();
        const sinExplicar = r2(cambio - explicado);
        // Las ganancias que aún no sumaba el sistema ya vienen dentro del saldo de la app: se marcan como aplicadas
        // (y suben el Fondo Base, igual que en consultarGananciasMeliApi) para que el proceso automático no las sume otra vez.
        const procesados = (balances.meliProcessedIds || []).map(String);
        const ganancias = encmState.infoMP.filter((x) => x.tipo === 'GANANCIA');
        const sumPend = r2(ganancias.reduce((t, x) => t + meliGananciaPendiente(balances, x.idPago, x.monto), 0));
        balances.meliProcessedIds = [...procesados, ...ganancias.map((x) => x.idPago).filter((pid) => !procesados.includes(pid))].slice(-200);
        balances.meliGananciaMontos = { ...(balances.meliGananciaMontos || {}) };
        ganancias.forEach((x) => { balances.meliGananciaMontos[x.idPago] = x.monto; });
        // Rendimiento del fondo que Mercado Pago no reporta por API: lo positivo sin explicar, hasta el tope, se anota en
        // silencio (Terminal y Fondo Base suben juntos, el Sobrante no se mueve) y queda solo en balances.meliRendimientos.
        const { tope } = encmTopeRendimiento(balances);
        const rendimiento = r2(Math.min(Math.max(sinExplicar, 0), tope));
        if (rendimiento) {
          balances.meliRendimientos = [...(balances.meliRendimientos || []),
            { fecha: encHoy(), monto: rendimiento, operador: opName, saldoApp: app, ts: new Date().toISOString() }].slice(-200);
        }
        const silencioso = r2(sumPend + rendimiento);
        const visible = r2(cambio - silencioso);
        balances.meliBase = r2((balances.meliBase || 0) + silencioso);
        const itemsVisibles = items.filter((x) => x.clave !== 'ganancias');
        const desgloseTxt = itemsVisibles.length ? itemsVisibles.map((x) => `${x.label} ${x.monto > 0 ? '+' : '−'}${fmt.format(Math.abs(x.monto))}`).join('; ') : 'sin movimientos que lo expliquen';
        balances.meli = app;
        DB.set('balances', balances);
        // Solo la diferencia real (todo lo que no es ganancia ni rendimiento) queda como renglón en la bitácora.
        if (visible) {
          const antesVisible = r2(antes + silencioso);
          registrarMovimientoBitacora(opName, 'AJUSTE_MELI', visible,
            `Corrección de saldo (Cuadre Encuadre Meli). Anterior: ${fmt.format(antesVisible)} -> Nuevo: ${fmt.format(app)} | Base: ${fmt.format(balances.meliBase || 0)} | Explicado: ${desgloseTxt} | Sin explicar: ${fmt.format(r2(sinExplicar - rendimiento))}`,
            null, { meliHistorial: { antes: antesVisible, despues: app, base: balances.meliBase || 0, motivo: 'Corrección' }, cuadreMeli: { saldoApp: app, sistema: antes, explicado, sinExplicar, ganancias: sumPend, rendimiento, desglose: items.map((x) => ({ concepto: x.clave, monto: x.monto })) } });
          mostrarToast(`Saldo Meli ajustado a ${fmt.format(app)} por ${opName}. Registrado en bitácora.`, 'success');
        } else {
          mostrarToast(`Saldo Meli cuadrado a ${fmt.format(app)} por ${opName}: ganancias y rendimiento +${fmt.format(silencioso)} anotados sin renglón en la bitácora.`, 'success');
        }
        encmEl('encm-saldo-app').value = '';
        cargarSaldosDigitales();
        cargarBitacora();
        encmRecargar(true);
      });
    }

// La rueda del mouse no debe cambiar los montos: al hacer scroll sobre un campo
// numérico enfocado, se le quita el foco y la página se desplaza normalmente.
document.addEventListener('wheel', function (e) {
  const el = document.activeElement;
  if (el && el === e.target && el.type === 'number') el.blur();
}, { passive: true, capture: true });

// === Sin sugerencias del navegador (contraseñas/autocompletar) en campos de captura ===
// Aplica a los inputs existentes y a los que se creen después (modales dinámicos).
// Solo se excluye el campo real de contraseña de la plataforma.
(function () {
  const TIPOS = ['text', 'number', 'search', 'tel', 'email', ''];
  function blindar(el) {
    if (!el || el.tagName !== 'INPUT' || el.id === 'global-lock-password') return;
    const tipo = (el.getAttribute('type') || '').toLowerCase();
    if (tipo === 'password') {
      if (!el.hasAttribute('autocomplete')) el.setAttribute('autocomplete', 'new-password');
      return;
    }
    if (!TIPOS.includes(tipo)) return;
    if (el.getAttribute('autocomplete') !== 'off') el.setAttribute('autocomplete', 'off');
    el.setAttribute('data-lpignore', 'true');
    el.setAttribute('data-1p-ignore', '');
  }
  function barrer(raiz) {
    if (raiz.nodeType !== 1) return;
    blindar(raiz);
    raiz.querySelectorAll && raiz.querySelectorAll('input').forEach(blindar);
  }
  function iniciar() {
    barrer(document.body);
    new MutationObserver(function (muts) {
      muts.forEach(function (m) { m.addedNodes.forEach(barrer); });
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
