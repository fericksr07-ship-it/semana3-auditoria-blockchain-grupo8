# Informe de auditoría y protección integral de la bóveda de garantías

**Caso:** CacaoAndes · **Materia:** Seguridad Blockchain y Smart Contracts (MCIB-C), Maestría en Ciberseguridad, UIDE · **Semana 3**

**Grupo 8:** Cevallos Toro, Henry Paul; Sandoval Robayo, Erick Fabian; Vallejos Tapia, Diana Carolina.

**Fecha de ejecución:** 21 de diciembre de 2026 (hora de Ecuador, UTC-05:00) · **Repositorio:** https://github.com/fericksr07-ship-it/semana3-auditoria-blockchain-grupo8 · **Base:** commit `c6394b2` ("first commit") del repositorio inicial del docente.

> Todo el ejercicio usa una organización ficticia y **exclusivamente fondos virtuales de desarrollo** en una EVM local en memoria. No se desplegó nada en redes públicas, no se atacó ningún contrato de terceros y no se usaron claves, frases semilla ni cuentas personales.

---

## 1. Decisión propuesta

**Recomendación: no autorizar ninguna operación empresarial con la bóveda; continuar el piloto únicamente en el laboratorio local con `BovedaSegura`, bajo las condiciones de la sección 10.** La versión corregida supera las 53 comprobaciones del caso y las 61 pruebas automáticas, pero eso demuestra que se corrigieron los tres defectos conocidos y que las funciones legítimas siguen disponibles; no demuestra que el módulo sea seguro para operar con fondos reales.

| Clase | Contenido |
|---|---|
| **Hechos comprobados** (con evidencia) | La versión vulnerable pierde el respaldo por reentrada: un receptor que aportó 0,8 recibe 4,0 y la víctima conserva 3,2 sin respaldo. Una cuenta externa pausa la bóveda vulnerable y se acepta un depósito cero. En `BovedaSegura` esos tres defectos no se reproducen; el receptor recupera solo 0,8; un fallo del receptor revierte todo; la víctima recupera 3,2 tras pausa y reanudación; las propiedades de contabilidad se cumplen en cada paso de la regresión. Las políticas T4 a T7 deciden como exige `docs/CONTRATO.md` y pasan las 53 comprobaciones del caso (A, O, D, M y B). |
| **Hipótesis y supuestos** | Que dos nombres de proveedor sean independientes de verdad; que el checkpoint se custodie fuera del alcance de quien pueda tocar la bitácora; que el administrador y seguridad sean personas e infraestructuras distintas; que el frontend real se comporte como la solicitud ficticia validada. |
| **Riesgos pendientes** | Administración de roles sin multifirma ni demora; valoración sin controles dentro del contrato; frontend, RPC y wallet fuera de alcance; monitor sin persistencia ni tratamiento de reorganizaciones; nonce y vencimiento sin consumo ni aplicación en Solidity. |
| **Quién autorizaría** | El comité del consorcio, tras revisión independiente, dos aprobaciones documentadas y una demora ordinaria de 24 horas (propuesta de gobierno; **no** implementada con multifirma ni *timelock*). |

---

## 2. Alcance y procedencia

**Componentes revisados:** `BovedaVulnerable.sol`, `BovedaSegura.sol`, `ReceptoresDePrueba.sol` (`ReceptorDePrueba`, `ReceptorQueRechaza`) y las cuatro políticas JavaScript de `src/actividad.mjs` (oráculos, solicitudes, monitor y bitácora). Datos: `datos/caso.json` y `datos/escenarios.json`.

**Entorno comprobado**

| Elemento | Versión o valor |
|---|---|
| Node.js / npm | v26.14.0 / 11.21.3 (Windows, PowerShell). El README pide Node 24; se usó v26.14.0 y todas las comprobaciones pasaron, pero la reproducción oficial es con Node 24. |
| Compilador | solc 0.8.30, objetivo EVM `shanghai` |
| Hardhat / ethers | 3.0.9 / 6.15.0 |
| OpenZeppelin Contracts | 5.4.0 (`AccessControl`, `Pausable`, `ReentrancyGuard`) |
| Red | `aula`: `edr-simulated`, chainId 31337, en memoria, sin RPC externo |
| Instalación | `npm ci --ignore-scripts` desde el `package-lock.json` incluido |

**Huellas SHA-256 de las fuentes revisadas** (por si no se usa git):

| Archivo | SHA-256 |
|---|---|
| `contracts/BovedaSegura.sol` (con T1–T3) | `5c1ef84d85729befd761c9808d76c5c65ab4095f5851007222e8ee9ecaa86dbf` |
| `contracts/BovedaVulnerable.sol` | `bcafe79155fead5ce54ea2f8797283970e6571dc03cd3438349e73b770767a81` |
| `contracts/ReceptoresDePrueba.sol` | `c9c3cd808b568ba6666c8fb8ac2fb9b1a6ac9b02772f317c6f30676863d265ab` |
| `src/actividad.mjs` (con T4–T7) | `bece6c277085813734294efa35126bd919a50a417d0f3ca28c41393d861c07e8` |
| `datos/escenarios.json` | `68658edf071807031659d6fcc789d62f4e2a03e3f314e37f4ae895471811f612` |

**Estado inicial comprobado** (salida de consola de la primera ejecución, antes de desarrollar T1 a T7): diagnóstico correcto con 8 de 8 pruebas base; recorrido inicial con **4 correctas, 49 pendientes y 0 errores**, código de salida 1. Ese resultado identificaba las tareas por desarrollar y no era una falla de instalación.

**Delimitación.** El alcance técnico son dos bóvedas locales, receptores de prueba y cuatro políticas. Las direcciones de las solicitudes y del monitor son ficticias (`0x…65` a `0x…6c`) y distintas de las cuentas efímeras que genera la EVM en cada sesión. Los precios, las solicitudes y los seis eventos son **entradas preparadas**.

**No se evaluó:** plataforma productiva, wallet conectada, frontend real, RPC externo, protocolo crediticio desplegado, mercado real ni préstamos flash reales, upgrades o proxies, nonces y vencimientos dentro de Solidity, ni un monitor conectado a una red. Esto no es una auditoría exhaustiva ni una autorización de despliegue.

---

## 3. Activos, actores y fronteras de confianza

| Elemento | Descripción | Capacidad / control |
|---|---|---|
| **Fondos virtuales** | ETH de desarrollo (1.000 por cuenta, `hardhat.config.js`) | Sin valor real |
| **Saldos y obligaciones** | `saldos[cuenta]` y `totalObligaciones` en cada bóveda | Deben cumplir: obligaciones = suma de saldos incluidos y balance ≥ obligaciones |
| **Administración** (`DEFAULT_ADMIN_ROLE`) | Cuenta 0 de la EVM | Concede y revoca roles; **no** pausa por sí misma |
| **Seguridad** (`PAUSADOR`) | Cuenta 1 | Pausa y reanuda; **no** puede concederse administración (A15) |
| **Víctima / cliente / externo** | Cuentas 2, 3 y 4 | Depositan y retiran; el externo no tiene rol |
| **Receptores** | `ReceptorDePrueba`, `ReceptorQueRechaza` | Contratos que reciben ETH y pueden reentrar o rechazar |
| **Política de valoración** | Dos fuentes, 8 decimales, 60 s, 10 % | Información de confianza del ejercicio |
| **Política de DApp** | Origen `http://localhost:5600`, red 31337, token, spender, límites | Configuración confiable |
| **Monitor y bitácora** | Seis eventos sintéticos, checkpoint | El checkpoint es un testigo confiable del ejercicio |

**Fronteras de confianza:** (1) usuario ↔ frontend; (2) frontend ↔ wallet/proveedor (EIP-1193); (3) proveedor ↔ nodo RPC; (4) bóveda ↔ receptores externos (la llamada con ETH cede el control); (5) bóveda ↔ fuentes de precio; (6) monitor ↔ bitácora ↔ checkpoint; (7) administración de roles ↔ el resto del equipo. Las fronteras 1 a 3, 5 y 7 solo se modelan con datos preparados o con una separación inicial de cuentas.

---

## 4. Hallazgos de la versión vulnerable

Escala usada: **Crítica / Alta / Media / Baja**, combinando probabilidad (precondiciones y costo del atacante) e impacto (respaldo, disponibilidad, integridad de registros) **en las condiciones del caso**, sin asignar automáticamente la categoría más alta.

### H1. Reentrada en el retiro (`BovedaVulnerable.retirarTodo`)

| Campo | Análisis |
|---|---|
| **Identificador y título** | H1, extracción de fondos por reentrada en el retiro |
| **Archivo y función** | `contracts/BovedaVulnerable.sol`, `retirarTodo()` |
| **Precondiciones** | Existen fondos de otros usuarios en la bóveda; el atacante controla un contrato con `receive()` que vuelve a llamar a `retirarTodo()`; basta un depósito pequeño. No requiere privilegios. |
| **Reproducción local** | Víctima deposita 3,2. `ReceptorDePrueba.iniciar()` deposita 0,8 y llama a `retirarTodo()`. La bóveda lee el saldo (0,8), envía ETH con `call` **antes** de poner el saldo en cero, el `receive()` reentra, ve otra vez 0,8 y repite mientras la bóveda tenga fondos (límite didáctico de 10 callbacks). Prueba **A01**; recibo "Reentrada vulnerable" (bloque 5, estatus 1). |
| **Impacto probado** | Balance de la bóveda: 3,2 → 0. El receptor recibió **4,0** habiendo aportado **0,8**. La víctima conserva `saldos = 3,2` y ningún ETH que lo respalde: pérdida del respaldo de las obligaciones. |
| **Severidad y fundamento** | **CRÍTICA.** Probabilidad alta (sin privilegios, costo mínimo, repetible) e impacto alto (compromete el respaldo de todos los titulares, y el estado interno sigue mostrando obligaciones que ya no se pueden pagar). Es la única de las tres que mueve fondos. |
| **Corrección aplicada** | `BovedaSegura.retirarTodo` sigue Comprobaciones–Efectos–Interacciones: valida saldo, **pone `saldos[msg.sender] = 0` y reduce `totalObligaciones` antes** de la llamada externa, comprueba el resultado de `call` (`TransferenciaFallida`) y emite `Retiro` solo si se completó. `nonReentrant` actúa como segunda defensa. |
| **Prueba y evidencia posterior** | A06 (retiro legítimo), A07 (segundo retiro rechazado: `SinSaldo`), **A08** (callback que absorbe el bloqueo: el receptor recupera solo 0,8; durante el callback `saldoDuranteCallback = 0` y obligaciones = 3,2), **A09** (callback que propaga el fallo: revierte todo), **A10** (receptor que rechaza ETH conserva su derecho), A16 (doce pasos). Recibo "Callback bloqueado y retiro propio permitido" (bloque 8, 2 eventos). |
| **Riesgo residual** | ETH forzado por vías ajenas al depósito (p. ej. `selfdestruct`) puede dejar balance > obligaciones: por eso la propiedad es *balance ≥ obligaciones* y no igualdad. Las integraciones futuras con otros contratos exigen modelar secuencias entre contratos. La regresión de 12 pasos es determinista, no *fuzzing* exhaustivo. |

### H2. Pausa y reanudación sin autorización (`BovedaVulnerable.pausar` / `reanudar`)

| Campo | Análisis |
|---|---|
| **Identificador y título** | H2, control de acceso ausente en pausa y reanudación |
| **Archivo y función** | `contracts/BovedaVulnerable.sol`, `pausar()` y `reanudar()` |
| **Precondiciones** | Ninguna: cualquier cuenta externa puede llamar a ambas funciones. |
| **Reproducción local** | `exito(v, 'pausar', [], externo)` y `v.pausado() == true`. Prueba **A02**. |
| **Impacto probado** | Se bloquean depósitos y retiros (`require(!pausado)`); no se pierden fondos. **Agravante:** como `reanudar()` también es pública, un atacante puede reabrir la bóveda tras una contención por seguridad y seguir explotando H1. |
| **Severidad y fundamento** | **MEDIA aislada** (afecta la disponibilidad, es reversible y no mueve fondos); **sube a ALTA por encadenamiento con H1**, porque neutraliza el procedimiento de contención. |
| **Corrección aplicada** | `_comprobarPausador()` usa `_checkRole(PAUSADOR)` de AccessControl y la invocan `pausar()` y `reanudar()` antes de cambiar estado. Revierte con `AccessControlUnauthorizedAccount`. El constructor separa administración y seguridad. |
| **Prueba y evidencia posterior** | **A11** (externo no pausa), **A12** (externo no reanuda), A13 (pausa legítima bloquea depósitos y retiros), A14 (reanudación permite recuperar el depósito), **A15** (seguridad no puede concederse administración). Recibos "Pausa no autorizada rechazada" (bloque 9, estatus 0, sin eventos), "Contención por seguridad" y "Recuperación autorizada". |
| **Riesgo residual** | El administrador puede conceder `PAUSADOR` a cualquier cuenta y revocarlo; no hay multifirma ni demora. La pausa de seguridad es inmediata por diseño; no revierte transferencias previas. |

### H3. Depósito de importe cero (`BovedaVulnerable.depositar`)

| Campo | Análisis |
|---|---|
| **Identificador y título** | H3, ausencia de validación del importe |
| **Archivo y función** | `contracts/BovedaVulnerable.sol`, `depositar()` |
| **Precondiciones** | Cualquier cuenta con gas para la transacción. |
| **Reproducción local** | `depositar()` con `msg.value = 0` se acepta (estatus 1). Prueba **A03**. |
| **Impacto probado** | No hay pérdida de fondos ni cambio de saldos (`saldos` y `totalObligaciones` quedan en 0). El impacto es de calidad: incumple el requisito del piloto, genera transacciones sin actividad económica y, en una versión con eventos, produciría registros que aparentan actividad. Observación: la versión vulnerable **no emite ningún evento**, así que el comentario del contrato sobre "el evento" no se puede comprobar en el código; esa ausencia, en sí misma, dificulta el monitoreo. |
| **Severidad y fundamento** | **BAJA.** Probabilidad alta pero impacto bajo: no compromete respaldo ni disponibilidad. |
| **Corrección aplicada** | `BovedaSegura.depositar` rechaza `msg.value == 0` con `CantidadCero`, usa `msg.value` (nunca un importe declarado), incrementa saldo y obligaciones y emite `Deposito`. |
| **Prueba y evidencia posterior** | **A04** (depósito registra saldo, obligación y evento), **A05** (cero revierte sin alterar obligaciones). |
| **Riesgo residual** | `maximoDeposito` es una política de interfaz, no un límite del contrato; un cliente puede depositar más llamando directamente al contrato. |

---

## 5. Regresión e invariantes

**Propiedades del comité.** (P1) `totalObligaciones` = suma de los saldos de los titulares incluidos en la prueba; (P2) balance de la bóveda ≥ `totalObligaciones`. No se exige igualdad universal porque un contrato puede recibir ETH por vías distintas del depósito.

**Secuencia de reentrada y estado observado en el callback (A08).** La víctima tiene 3,2 registrados. El receptor deposita 0,8 (obligaciones 4,0) y llama a `retirarTodo()`. Antes de enviar ETH la bóveda deja `saldos[receptor] = 0` y obligaciones = 3,2. En el callback, el receptor lee `saldoDuranteCallback = 0` y `obligacionesDuranteCallback = 3,2` (el estado ya es consistente) y su reintento revierte por `nonReentrant`. Como este receptor **absorbe** el bloqueo (`try/catch`), el retiro termina y recupera exactamente 0,8; `bloqueos = 1`. Con el receptor que **propaga** el fallo (A09) revierte toda la transacción: el estado queda idéntico al anterior y `recibido = 0`.

**Receptor que rechaza ETH (A10).** La llamada de pago falla, `retirarTodo` revierte con `TransferenciaFallida` y la reversión completa **restaura** saldo y obligaciones: el derecho de retiro se conserva (activos = obligaciones = suma = 0,8).

**Estado antes y después (sesión local, `demostracion.json`):**

| Momento | Balance | Obligaciones | Saldo de la víctima |
|---|--:|--:|--:|
| Vulnerable, antes | 3,2 | 3,2 | 3,2 |
| Vulnerable, después de la reentrada | **0** | 0 | **3,2 sin respaldo** |
| Corregida, tras el callback | 3,2 | 3,2 | 3,2 |
| Corregida, final (pausa → reanudación → retiro) | 0 | 0 | 0 (la víctima recuperó 3,2) |

**Pausa.** En pausa se rechazan depósitos y retiros con `EnforcedPause` (A13); los fondos no se mueven y la invariante se conserva. La reanudación por seguridad permite el retiro legítimo (A14). Una pausa **no** revierte transferencias anteriores: en la versión vulnerable los 4,0 ya habían salido.

**Secuencia determinista de doce pasos (A16).** Dos usuarios alternan depósitos crecientes (0,01 a 0,12) y retiran cada tres pasos (pasos 3, 6, 9 y 12). Tras **cada** operación se compara obligaciones, suma de saldos y activos; el cierre deja 0,11 con las tres cifras iguales. Es una regresión **determinista**: cubre ese recorrido, no todos los estados posibles.

**Límite de la cobertura.** Las 53 comprobaciones del caso y las 8 de entorno verifican los comportamientos exigidos, pero no se ejecutó un control de mutaciones (introducir defectos deliberados para ver si las pruebas los detectan). Por eso no se afirma que detecten cualquier defecto: por ejemplo, la regresión de doce pasos es una secuencia determinista, no un recorrido exhaustivo ni *fuzzing*.

---

## 6. Dependencias y valoración (T4)

**Reglas aplicadas (enteros de 8 decimales, BigInt).** Orden: activo y arreglo → reloj y spot → cada fuente (conocida y no repetida, escala, vigencia, precio) → al menos **dos grupos de proveedor distintos según la política** (QUORUM; el grupo lo fija la política, no un campo de la fuente) → desacuerdo entre fuentes → desviación del spot. Con 250,00000000 en ambas fuentes, antigüedad de 10 s y spot 250: **OK, referencia 250**.

| Control | Regla | Frontera | Prueba |
|---|---|---|---|
| Vigencia | `actualizado` entero positivo, no futuro, edad ≤ 60 s | 60 s se acepta; 61 s y futuro no | O02, O03, O09 |
| Desacuerdo | `(mayor − menor)·10000 ≤ menor·1000` | 10 % exacto se acepta | O09 |
| Desviación del spot | `abs(spot − media)·10000 ≤ media·1000` | +10 % exacto OK; +1 unidad → `DESVIACION` | O09 |
| Independencia | Dos nombres del mismo proveedor no cuentan como dos | `QUORUM` antes de promediar | O07 |
| Formato | Cadena decimal canónica, positiva, ≤ uint256 | `0`, `-1`, `1.5`, `01` → `PRECIO` | O04 |

**Cálculo ilustrativo** (100 unidades de garantía, factor 50 %, precio con 8 decimales): crédito = 100 × 250 × 0,5 = **12.500** con la referencia; con el spot alterado de 450 resultaría 100 × 450 × 0,5 = **22.500**, un **80 %** más (diferencia de 200 sobre 250). La política bloquea ese dato por `DESVIACION` (80 % > 10 %).

**Por qué la liquidez temporal amplifica y no justifica.** Un préstamo flash da capital momentáneo para mover un precio *spot* en un mercado delgado; es un **amplificador** de una debilidad que ya existe (depender de un precio manipulable en la misma transacción), no su causa. La decisión de aceptación depende solo de lote, política y reloj: con `liquidezTemporal` de 1 o de 1.000.000.000 el resultado es idéntico (**O10**, `DESVIACION`). Más capital puede abaratar la manipulación, pero **no convierte un dato rechazado en aceptable**. El ejercicio no reproduce un mercado ni implementa un préstamo flash.

**Dónde se aplicarían controles equivalentes en una integración real** (no implementados aquí en Solidity): en el contrato o adaptador que consume el precio y antes de modificar garantías o deuda: vigencia y latido máximos, desviación frente a otra fuente o a un promedio temporal, rechazo de precios en la misma transacción que movió el mercado, profundidad mínima de liquidez, límites por bloque y por usuario, y cierre automático (*circuit breaker*) hacia una pausa. Qué evidencia permitiría confiar: documentación de los proveedores y de sus decimales, pruebas de independencia operativa, historial de latidos y de desviaciones, y pruebas con precios extremos. La asignación de proveedores del ejercicio es información de confianza: dos nombres no demuestran independencia real.

---

## 7. Solicitudes y permisos (T5)

`validarSolicitud` es una función pura: no firma, no demuestra identidad, no garantiza ejecución y **no consume nonces**. Decodifica el calldata con `ABI_SOLICITUD.parseTransaction` y exige que su recodificación reproduzca los bytes recibidos (rechaza selectores desconocidos y bytes sobrantes). Los importes son cadenas decimales canónicas procesadas con **BigInt**: 100000000000000001 wei conserva su precisión (D10), algo que `Number` perdería.

| Caso | Entrada | Decisión | Prueba |
|---|---|---|---|
| Depósito legítimo | 0,1 ETH a la bóveda, intención coherente | **OK** (resumen en cadenas) | D01 |
| Aprobación acotada | `approve` del token al spender previsto, 100 tokens | **OK** | D02 |
| Origen parecido | `http://localhost.seguro-ejemplo.test` | `ORIGEN` | D03 |
| Otra red | chainId 1 | `RED` | D04 |
| Otra cuenta | cuenta ≠ esperada | `CUENTA` | D05 |
| Otro destino | destino no previsto | `DESTINO` | D06 |
| Secretos | campo `mnemonic` anidado | `SECRETOS` | D07 |
| Vencida | `vence = ahora` | `VENCIDA` | D08 |
| Aprobación ilimitada | `approve(spender, 2²⁵⁶−1)` aunque la etiqueta diga acotada | `APROBACION` | D09 |
| Nonce usado | `UTILIZADO-01` | `NONCE` | D11 |
| Intención ≠ calldata | calldata retira, la etiqueta dice depositar | `INTENCION` | D12 |
| Calldata ajeno | `0xdeadbeef` o bytes sobrantes | `DATOS` | D13 |
| Cambio de cuenta o red | la política posterior ya no coincide con el contexto | rechazo | D14 |

**Qué aporta decodificar y usar BigInt.** La decisión se toma sobre lo que el contrato ejecutaría (selector, argumentos, destino y valor), no sobre nombres de acciones enviados por el frontend; y los importes grandes no se redondean.

**Persistencia del nonce y revalidación.** Una aplicación real tendría que guardar el nonce como usado de forma atómica (por ejemplo, en una base de datos con restricción de unicidad o en un mapa del contrato), marcarlo solo al autorizar la firma, y **volver a validar inmediatamente antes de pedir la firma**: cuenta y red pueden cambiar por los eventos `accountsChanged` y `chainChanged` del proveedor (EIP-1193), el tiempo avanza y otra pestaña pudo usar el nonce. El vencimiento tampoco se aplica en los métodos Solidity de la bóveda.

**Qué no reemplaza esta política:** la pantalla de la wallet y la lectura humana de la transacción (firma a ciegas), las protecciones del dominio y del *hosting* del frontend, la validación de la respuesta del RPC, los límites dentro del contrato y los tokens con permisos reales (`approve` real al spender, revocaciones y límites en el token).

---

## 8. Alertas y evidencia del monitor (T6 y T7)

**Eventos y alertas.** Los seis eventos son sintéticos y normalizados; la cabeza preparada es 120 (todos tienen ≥ 3 confirmaciones).

| # | Bloque | Evento | Actor | Resultado |
|--:|--:|---|---|---|
| 1 | 100 | `RolConcedido` OPERADOR | administrador | Sin alerta (concesión operativa legítima) |
| 2 | 101 | `Pausa` | pausador conocido | **PAUSA**, MEDIA |
| 3 | 102 | `Transferencia` 250 | — | Sin alerta (≤ umbral 1000) |
| 4 | 103 | `Actualizacion` | `0x…6c` | **ACTUALIZACION_NO_APROBADA**, CRÍTICA (el cambio aprobado es de `0x…6b`, tx `0x…32`, bloques 100–104) |
| 5 | 105 | `RolConcedido` ADMIN | `0x…6c` (no es el administrador) | **ESCALAMIENTO**, CRÍTICA |
| 6 | 106 | `Transferencia` 1500 | — | **TRANSFERENCIA_ALTA**, ALTA (> 1000) |

**Incidente.** La actualización no aprobada (bloque 103) y el escalamiento (bloque 105) están a 2 bloques, dentro de la ventana de 3, con el mismo actor `0x…6c`: se correlacionan en **un incidente CRÍTICO** con ambas claves como evidencia y la acción "preservar evidencia y solicitar pausa al responsable autorizado". Un actor que primero actualiza sin aprobación y luego se concede administración sugiere una toma de control; es una **hipótesis a confirmar**, no una prueba de extracción de fondos.

**Identidad y filtros.** Identidad del log: `chainId:txHash(minúsculas):logIndex`. Se ignoran otro ámbito (red o contrato, M05), logs `removed` (M04), bloques futuros y eventos con menos de 3 confirmaciones (`cabeza − bloque + 1 ≥ 3`, M03); el mismo log recibido dos veces no duplica (M02); señales a más de 3 bloques no se correlacionan (M08). Un cambio aprobado dentro de su ventana no alerta (M06); con actor conocido fuera de la ventana sí (M07).

**Bitácora y checkpoint (T7).** `crearBitacora` encadena cada evento con SHA-256 sobre JSON canónico `{indice, anterior, evento}`. `verificarBitacora` compara primero la cantidad (`LONGITUD`), luego índice, enlace anterior y hash recalculado (`CADENA`) y al final el cierre con `ultimoHash` (`CHECKPOINT`).

| Manipulación | Resultado | Prueba |
|---|---|---|
| Sin alterar | `OK` (6 registros) | B01 |
| Modificar un evento | `CADENA` | B02 |
| Reordenar registros | `CADENA` | B03 |
| Truncar el final | `LONGITUD` | B04 |
| Rehacer toda la cadena de hashes con un evento cambiado | `CHECKPOINT` (el cierre ya no coincide con el testigo original) | B05 |
| Reemplazar **log y checkpoint juntos** | `OK` — **no se detecta** (conclusión por diseño, no probada por el repositorio; B05 prueba el caso contrario) | — |

**Límites del monitor.** Usa entradas preparadas y no un *parser* de proveedores; la cabeza es un dato fijo; no persiste estado ni trata reorganizaciones más allá de `removed` y de las confirmaciones; las reglas son estáticas (cuatro códigos); la correlación solo cubre la pareja actualización + escalamiento; **no ejecuta ninguna acción administrativa** (no pausa por sí solo); y una alerta no demuestra por sí sola extracción de fondos.

**Custodia del checkpoint.** El checkpoint de `evidencias/` está junto a la bitácora porque es un ejercicio. Guardarlos juntos **no impide** una reescritura coordinada: la verificación contrasta la bitácora con el testigo y, si ambos se reemplazan a la vez, el resultado sería `OK` (conclusión de diseño que el repositorio no prueba; B05 solo cubre reescribir hashes sin cambiar el checkpoint). En una operación real debe custodiarse fuera del control de quien pueda modificar la bitácora: otro custodio, copia de solo anexado o WORM, firma de quien emite el testigo y, si se justifica, anclaje periódico en una fuente externa. Además, la bitácora no es una *blockchain* y el *hash* no acredita al autor sin firmas.

---

## 9. Respuesta y gobierno de cambios

El procedimiento completo está en [`docs/RESPUESTA.md`](RESPUESTA.md) (sección "Aplicación al caso CacaoAndes"): cronología con hechos e hipótesis, responsables, preservación, pausa, recuperación y aviso simulado.

**Resumen.** (1) *Detección:* incidente crítico del monitor en los bloques 103–105. (2) *Preservación antes de cambiar nada:* código y versiones, parámetros, estado de saldos y obligaciones, recibos, alertas, bitácora y checkpoint, con SHA-256 y responsable. (3) *Contención:* seguridad ejecuta `pausar()` (recibo conservado; el monitor no lo hace). (4) *Recuperación:* causa identificada, corrección revisada por una persona independiente, 61 pruebas correctas, respaldo verificado (balance ≥ obligaciones y suma de saldos), roles revisados, **dos aprobaciones** documentadas y **demora ordinaria de 24 horas** para cambios relevantes; la reanudación la ejecuta seguridad y se comprueba el retiro legítimo de la víctima. (5) *Seguimiento:* observación de nuevas operaciones y cierre con riesgos aceptados por el comité.

**Distinción importante.** Las dos aprobaciones y la demora de 24 horas son una **propuesta de gobierno documental**. **No** hay `TimelockController` ni multifirma desplegados: en la EVM solo existen `DEFAULT_ADMIN_ROLE` y `PAUSADOR`. La pausa de emergencia puede ser inmediata, pero no concede facultad de retirar fondos ni de alterar código. Las bóvedas son contratos independientes e inmutables, sin *upgrade*; cualquier migración exigiría un diseño que preserve los derechos de los titulares.

---

## 10. Condiciones para continuar y medidas pendientes

**Medidas priorizadas antes de operar fuera del laboratorio**

1. **Administración de roles.** Hoy el administrador concede y revoca `PAUSADOR` sin demora ni cuórum. Poner `DEFAULT_ADMIN_ROLE` en una multifirma con *timelock* (y valorar el cambio de administrador con demora, p. ej. `AccessControlDefaultAdminRules`), registrar cada concesión y revisar los roles periódicamente. Separar personas e infraestructura entre administración y seguridad; una separación de direcciones no es separación de funciones.
2. **Custodia del checkpoint y de la evidencia.** Almacenar el testigo fuera del alcance de quien opere la bitácora (custodio distinto, copia inmutable, firma), con procedimiento de verificación periódica y de recuperación.
3. **Dependencias de valoración.** Antes de cualquier crédito: controles en el contrato consumidor (vigencia, desviación, profundidad, límites por bloque), demostración de independencia real de los proveedores y pruebas con precios extremos. Mientras tanto, la valoración no autoriza préstamos.
4. **Frontend, RPC y wallet.** Verificar el origen y la integridad del frontend publicado, validar red y cuenta en cada firma, persistir y consumir nonces, y probar la visualización de la transacción en la wallet (evitar firma a ciegas). Validar la coherencia de respuestas del RPC y tener alternativas.
5. **Monitor de producción.** Persistencia del estado, tratamiento de reorganizaciones, *parser* de proveedores, alertas con responsables reales y pruebas de disponibilidad del propio monitor.

**Condiciones de aprobación del piloto (propuesta):** revisión independiente de la versión corregida; 61 pruebas correctas desde una carpeta limpia; evidencias preservadas y verificadas; roles revisados; las medidas 1 a 4 resueltas o aceptadas por escrito por el comité con su responsable y fecha; y una nueva evaluación si cambia el código, el compilador o las dependencias.

**Reflexión.** Las pruebas verdes enseñan que el código cumple un contrato, no que el sistema es seguro. Los tres defectos iniciales se corrigen con un orden de operaciones, una autorización y una validación; los riesgos más difíciles son organizacionales: quién puede cambiar roles, quién custodia el testigo, quién decide reanudar. El resultado es alentador para el laboratorio y insuficiente para autorizar fondos reales.

---

## 11. Matriz de evidencia

Los archivos están en `evidencias/` (misma sesión; los hashes y las cuentas cambian entre sesiones, los resultados no). *Local* = recibos de la EVM; *preparada* = datos de `escenarios.json`; *sintética* = eventos del monitor.

| Afirmación | Prueba | Archivo y campo | Resultado y límite |
|---|---|---|---|
| La reentrada vacía la bóveda vulnerable | A01 | `resultados.json` (A01); `demostracion.json` → `vulnerable`; recibo "Reentrada vulnerable" | Receptor 4,0 con aporte 0,8; saldo de la víctima 3,2 sin respaldo. *Local.* |
| Cualquiera pausa la vulnerable | A02 | `resultados.json` (A02) | `pausado = true`. *Local.* |
| La vulnerable acepta depósito cero | A03 | `resultados.json` (A03) | Estatus 1, saldos 0. *Local.* |
| T1: depósito válido, cero rechazado | A04, A05 | `resultados.json`; recibo "Depósito víctima corregida" (1 evento) | `CantidadCero`; obligaciones sin cambio. *Local.* |
| T2: retiro único con CEI | A06, A07, A08 | `demostracion.json` → `corregida.despuesCallback` | Durante el callback saldo 0 y obligaciones 3,2. *Local.* |
| T2: falla de transferencia revierte todo | A09, A10 | `resultados.json` | Estado idéntico; derecho conservado. *Local.* |
| T3: solo `PAUSADOR` pausa y reanuda | A11 a A15 | `resultados.json`; recibos de pausa, contención y recuperación | Rechazo con `AccessControlUnauthorizedAccount`. El administrador sigue pudiendo gestionar roles. |
| Invariantes en doce pasos | A16 | `resultados.json` (A16) → activos 0,11 = total = suma | Regresión determinista, no *fuzzing*. |
| Recuperación de la víctima | A14, recibos 6–8 | `demostracion.json` → `corregida.final`; `recibos.json` | Víctima recupera 3,2; balance y obligaciones 0. *Local.* |
| T4: referencia aceptada, spot alterado bloqueado | O01, O08 | `demostracion.json` → `oraculo` | `OK` 250 / `DESVIACION`. *Preparada.* |
| Crédito 12.500 frente a 22.500 | O10 | `demostracion.json` → `valoracionIlustrativa` | Cálculo ilustrativo; sin mercado ni préstamo. |
| Liquidez temporal no cambia la decisión | O10 | `resultados.json` (O10) | Resultado idéntico con 1 y 1.000.000.000. |
| Fronteras de 60 s y 10 % inclusivas | O09 | `resultados.json` | Frontera acepta, +1 rechaza. *Preparada.* |
| T5: solicitud legítima aceptada | D01, D02 | `demostracion.json` → `solicitud` | Resumen en cadenas. *Preparada.* |
| T5: rechazos por contexto, secretos e intención | D03 a D14 | `resultados.json` | No firma ni consume nonces. |
| T6: 4 alertas y 1 incidente | M01 a M08 | `alertas.json` | Eventos *sintéticos*, no recibos de la bóveda. |
| T7: cadena y checkpoint | B01 a B05 | `bitacora.json`, `checkpoint.json` | Reescritura coordinada de log y checkpoint no detectada por diseño (análisis, no prueba). |
| Estado inicial 4/53 | — | Salida de consola de la primera ejecución | Antes de T1–T7 (captura de pantalla de la sesión; no es un archivo de `evidencias/`). |
| 61 pruebas automáticas | todas | `pruebas.txt` (TAP) | `# pass 61`, `# fail 0`. |

---

## 12. Cómo reproducir

```sh
node --version                         # se usó v26.14.0 (el README pide 24)
npm.cmd ci --ignore-scripts            # en PowerShell de Windows
node scripts/diagnostico.mjs           # 8/8
node scripts/compilar.mjs
node scripts/ejecutar.mjs              # 53/53 y escribe salidas/ (seis JSON)
node --test test/*.test.mjs            # 61/61
```

---

## 13. Referencias y versiones

Versiones: Node.js v26.14.0, npm 11.21.3, solc 0.8.30, Hardhat 3.0.9, ethers 6.15.0, OpenZeppelin Contracts 5.4.0, EVM `shanghai`.

- Reyes, I. (2026). *Auditoría de Smart Contracts y Seguridad de Plataformas Blockchain*; *Verificación de propiedades en contratos inteligentes* (Saber más). Material docente de la semana 3. UIDE / EIG Campus.
- Solidity Team. *Security considerations*, v0.8.30: reentrada, llamadas externas y patrón Checks-Effects-Interactions. https://docs.soliditylang.org/en/v0.8.30/security-considerations.html
- OpenZeppelin. *Contracts 5.x*: `Pausable`, `ReentrancyGuard` (https://docs.openzeppelin.com/contracts/5.x/api/utils) y *Access control* (https://docs.openzeppelin.com/contracts/5.x/access-control).
- OpenZeppelin (2026). *Four Layers of DeFi Risk*. https://www.openzeppelin.com/news/four-layers-of-defi-risk
- Chainalysis. *Euler Finance flash loan attack* (2023). https://www.chainalysis.com/blog/euler-finance-flash-loan-attack/
- Vogelsteller, F., et al. *EIP-1193, Ethereum Provider JavaScript API*. https://eips.ethereum.org/EIPS/eip-1193
- Nomic Foundation. *Hardhat 3, Network management*. https://hardhat.org/docs/explanations/network-management
- ethers. *Documentation v6*. https://docs.ethers.org/v6/single-page/
- Chainlink. *Data feeds API reference*: decimales y `updatedAt` como datos que interpreta el consumidor. https://docs.chain.link/data-feeds/api-reference
- Nelson, A., Rekhi, S., Souppaya, M., y Scarfone, K. (2025). *NIST SP 800-61 Rev. 3*. https://csrc.nist.gov/pubs/sp/800/61/r3/final
- NIST (2024). *Cybersecurity Framework 2.0*. https://www.nist.gov/cyberframework
- Fundación Ethereum (2026). *Firma clara* (ERC-7730). https://clearsigning.org
- MediRuta (laboratorio guiado de la semana 3): procedimiento de referencia adaptado a CacaoAndes.
- Rúbrica institucional (`docs/Rubrica_institucional.png`): cuatro criterios sobre 40 puntos.
