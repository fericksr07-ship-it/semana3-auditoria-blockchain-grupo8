# Procedimiento de respuesta y recuperación

Autor: Iván Reyes · Guía de trabajo para completar en el informe

El ejercicio requiere convertir las alertas en decisiones. Este documento asigna funciones y define información mínima; el estudiante debe aplicarlo al caso, proponer tiempos objetivo y justificar sus criterios. No se envían mensajes ni se ejecutan acciones fuera de la EVM local.

## Responsabilidades

| Función | Responsabilidad | Evidencia que conserva |
|---|---|---|
| Auditoría | Validar hallazgo, causa, impacto y remediación | Código revisado, pruebas y conclusiones |
| Seguridad | Ejecutar pausa autorizada y preservar configuración | Recibo, estado y cronología |
| Administración | Revisar asignaciones y revocar permisos según aprobación | Roles, cambios y justificación |
| Comité | Aprobar recuperación y cambios relevantes | Dos aprobaciones independientes documentadas |
| Operación | Supervisar reapertura y atender anomalías | Métricas, alertas y verificación posterior |

Estas funciones son organizacionales. La EVM solo implementa administración de roles y PAUSADOR; no ejecuta votaciones ni dos firmas. Seguridad puede reanudar técnicamente, pero el procedimiento exige la revisión y aprobación previas.

## Detección y clasificación

Registre identificador, instante, origen, contrato, red y señales correlacionadas. Distinga logs preparados del monitor, recibos locales y posibles hipótesis. Confirme ámbito, identidad del log y número de confirmaciones; registre si un evento es removido. Una alerta no demuestra por sí sola extracción de fondos.

## Preservación

Antes de cambiar configuraciones, conserve fuentes, versiones, parámetros, estado, saldos, obligaciones, recibos, alertas y cronología. Calcule hashes de las copias y asigne responsable. El checkpoint debe conservarse en una ubicación independiente protegida, con procedencia documentada; el archivo de ejemplo dentro del mismo equipo no ofrece esa independencia.

## Contención

Ante exposición confirmada, seguridad pausa las funciones afectadas y conserva el recibo. Verifique que depósitos y retiros están bloqueados, y documente el efecto sobre usuarios legítimos. El monitor no dispara esa transacción automáticamente. La pausa no revierte transferencias previas ni recupera fondos de la implementación vulnerable.

Decida si además corresponde deshabilitar una interfaz, limitar integraciones, revocar un rol o rotar una credencial. Justifique cada medida según la causa y la autoridad disponible. Estas medidas externas se proponen por escrito y no se ejecutan en la práctica.

## Remediación y control del cambio

Identifique la versión corregida y sométala a revisión independiente. Conserve regresión, verificación de respaldo y comparación del comportamiento legítimo. Para cambios ordinarios se proponen dos aprobaciones y demora mínima de 24 horas, con capacidad de cancelar antes de ejecutar. Son condiciones del plan; no hay TimelockController ni multifirma desplegados.

La pausa de emergencia puede ser inmediata por seguridad, pero no debe conceder facultad arbitraria para retirar fondos o alterar código. Este ejercicio usa contratos independientes e inmutables, sin mecanismo de upgrade; cualquier migración empresarial requeriría un diseño adicional que preserve los derechos de los titulares.

## Recuperación

Defina una lista de aceptación verificable: causa identificada, hallazgos corregidos, 61 pruebas correctas, saldos y respaldo consistentes, roles revisados, dependencia de valoración validada, evidencias preservadas y aprobación documentada. Reanude en la EVM con seguridad y compruebe el retiro legítimo de la víctima. Observe nuevas operaciones y documente resultados antes del cierre.

## Comunicación y cierre

Redacte para el informe un aviso simulado que diferencie hechos e hipótesis e indique operaciones afectadas y próximo hito de revisión. No lo envíe. Conserve cronología, tiempo de detección y contención propuesto, efectos, causa, riesgo residual y acciones con responsable. El comité acepta los riesgos que permanezcan y registra las condiciones para una futura operación.


---

# Aplicación al caso CacaoAndes

Grupo 8 · Ejecución del 21 de diciembre de 2026 · Todo el ejercicio ocurre en una EVM local con fondos virtuales; **no se envía ningún mensaje ni se ejecuta ninguna acción fuera del laboratorio**.

## 1. Tiempos objetivo propuestos

Son metas de diseño del procedimiento para el piloto, no mediciones de este ejercicio.

| Etapa | Objetivo | Responsable | Criterio de cumplimiento |
|---|---|---|---|
| Detección y clasificación | 15 minutos desde la alerta confirmada | Equipo de respuesta | Alerta con red, contrato, actor, bloque y clave de log |
| Preservación | Antes de cualquier cambio de configuración; 1 hora | Seguridad con Auditoría | Copias con SHA-256 y responsable asignado |
| Contención (pausa) | 30 minutos desde la confirmación de exposición | Seguridad | Recibo de `pausar()` conservado y bloqueo comprobado |
| Validación técnica | 1 jornada | Auditoría | Causa identificada y 61 pruebas correctas |
| Aprobación de recuperación | Después de la validación; 24 horas de demora ordinaria para cambios relevantes | Comité (dos aprobaciones) | Acta con las dos aprobaciones independientes |
| Reanudación y seguimiento | Tras la aprobación; seguimiento de 7 días | Seguridad y Operación | Retiro legítimo comprobado y sin nuevas anomalías |

## 2. Cronología: hechos comprobados e hipótesis

Los bloques 100 a 106 son los de los **eventos sintéticos** del monitor, no de la EVM local; los recibos locales tienen otra numeración (`evidencias/recibos.json`).

| Bloque | Hecho comprobado por el monitor | Hipótesis pendiente de confirmar |
|--:|---|---|
| 100 | Concesión legítima de rol OPERADOR por el administrador | — |
| 101 | Pausa por el pausador conocido (alerta MEDIA) | Ejercicio de la capacidad de pausa autorizada |
| 102 | Transferencia ordinaria de 250 | — |
| 103 | **Actualización no aprobada** por `0x…6c` (el cambio aprobado era de `0x…6b`, tx `0x…32`) | Cuenta comprometida, error de proceso o sustitución del actor aprobado |
| 105 | **`0x…6c` se concede ADMIN**, siendo distinto del administrador | Escalamiento deliberado de privilegios |
| 106 | Transferencia de 1500, mayor que el umbral de 1000 (alerta ALTA) | Posible consecuencia del cambio no aprobado; no está demostrada |
| — | Incidente crítico: señales 103 y 105 a 2 bloques de distancia (ventana de 3) | Toma de control de la administración |

Una alerta no demuestra por sí sola extracción de fondos. El impacto sobre saldos solo se establece comparando balance, obligaciones y saldos con los recibos.

## 3. Aplicación de cada etapa

**Detección.** Identificador del incidente: pareja de claves `31337:…04:0` y `31337:…05:0` (ver `alertas.json`). Se confirma ámbito (red 31337, contrato `0x…66`), identidad del log, tres confirmaciones y que ninguno esté `removed`.

**Preservación (antes de cambiar nada).** Responsable: Seguridad, con Auditoría como testigo. Conservar: código y versiones (SHA-256 de las fuentes, `package-lock.json`), parámetros y políticas, estado de las bóvedas (balance, obligaciones y saldos), recibos, `alertas.json`, `bitacora.json` y **`checkpoint.json` en una ubicación independiente protegida**, con la procedencia documentada. El checkpoint dentro del mismo equipo no ofrece esa independencia.

**Contención.** Seguridad ejecuta `pausar()`; se comprueba que depósitos y retiros revierten con `EnforcedPause` y se documenta el efecto sobre usuarios legítimos (no pueden retirar hasta la reanudación). La pausa **no revierte transferencias previas** ni recupera fondos de la implementación vulnerable. El monitor no dispara esta transacción. Medidas externas propuestas, sin ejecutar en la práctica: deshabilitar la interfaz, revocar el rol de `0x…6c` y rotar credenciales; cada una exige autoridad y justificación por causa.

**Recuperación.** Lista de aceptación verificable (todas deben cumplirse):

- [ ] Causa identificada y documentada (cuenta, cambio y vía de escalamiento).
- [ ] Hallazgos corregidos y revisados por una persona independiente.
- [ ] 61 pruebas correctas desde una carpeta limpia (`npm ci --ignore-scripts`, Node 24).
- [ ] Balance ≥ obligaciones y obligaciones = suma de saldos verificados.
- [ ] Roles revisados: ningún `ADMIN` ni `PAUSADOR` no justificado; revocación documentada.
- [ ] Dependencia de valoración validada (vigencia, desviación e independencia).
- [ ] Evidencias preservadas, con SHA-256 y checkpoint custodiado fuera del alcance de quien modifica la bitácora.
- [ ] **Dos aprobaciones independientes** del comité y **demora ordinaria de 24 horas** para cambios relevantes (condición de gobierno propuesta; no es multifirma ni *timelock* desplegado).

Con la lista cumplida, Seguridad reanuda (`reanudar()`) y se comprueba el retiro legítimo de la víctima; se observan las nuevas operaciones y se documentan los resultados antes del cierre.

**Frontend, RPC y dependencias que requieren verificación adicional antes de operar:** origen e integridad del frontend publicado (dominios parecidos, `http://localhost:5600` es solo del laboratorio); validación de cuenta y red en cada firma; nonces persistidos y consumidos; visualización de la transacción en la wallet; coherencia y disponibilidad del RPC; independencia real de los proveedores de precio y controles de vigencia y desviación dentro del contrato que los consuma.

## 4. Aviso simulado (no se envía)

> **Asunto:** Incidente de seguridad en el módulo de garantías CacaoAndes (piloto, entorno de laboratorio)
>
> **Estado:** contenido y en investigación. **Hechos confirmados:** a partir del bloque 103 se registró una actualización no aprobada y, en el bloque 105, la concesión del rol de administración a la misma cuenta, que no es la administradora autorizada; el monitor generó un incidente crítico. Seguridad pausó el módulo; los depósitos y retiros están suspendidos. **Hipótesis en estudio:** compromiso de una cuenta o error de proceso; aún no se ha demostrado pérdida de fondos. **Operaciones afectadas:** depósitos y retiros del módulo de garantías. **Próximo hito:** validación técnica y revisión del comité en 24 horas; se informará antes de cualquier reanudación.
>
> Responsable de comunicación: Operación. Este aviso es un texto de práctica y no se ha enviado.

## 5. Cierre y registro

Se conserva cronología, instante de detección y de contención propuestos, efectos, causa, riesgo residual y acciones con responsable. El comité acepta por escrito los riesgos que permanezcan y registra las condiciones para una futura operación. Riesgos que permanecen en este ejercicio: administración de roles sin multifirma ni demora, custodia del checkpoint, valoración sin controles dentro del contrato, frontend y RPC fuera de alcance, y monitor sin persistencia ni tratamiento completo de reorganizaciones.
