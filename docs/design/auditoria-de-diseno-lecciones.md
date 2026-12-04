# Cómo auditar que las apps coinciden con el diseño

Lecciones de la auditoría del rediseño «opción 3» (diciembre de 2026), para que la próxima no deje pasar diferencias.

## Qué pasó

- **Primera auditoría (2 de diciembre).** Sacó 554 capturas de los recorridos principales y encontró unas 60 diferencias. Se arreglaron todas en #437.
- **Auditoría final (3 de diciembre).** Leyó el HTML de los ~1.140 tableros y los comparó con el código. Encontró 284 diferencias más y un segundo agente confirmó 274:

| Tipo | Cantidad |
|---|---|
| Diseño | 181 |
| Menores | 84 |
| Textos | 5 |
| Errores | 4 |

Ninguna rompía un recorrido, pero todas se veían distintas del tablero que aprobó la dueña.

## Por qué se escaparon

1. **El plan revisaba solo una parte de los tableros.** La lista de revisión (`redesign-audit-checklist.md`) dividía los tableros en tres niveles:
   - Nivel 1: el primer tablero de cada pantalla.
   - Nivel 2: un estado de cada cinco en Android.
   - Nivel 3: un solo caso por patrón (carga, error, rechazo) en un equipo. El resto lo leía en el código un agente.

   De 1.078 tableros, la mayoría nunca se comparó uno a uno.
2. **Comparar capturas a ojo no alcanza.** Una captura al lado del tablero muestra lo grande: un botón de más o una columna que falta. No muestra 72 pt contra 56 pt, rosa 50 contra rosa 100, Work Sans 14/400 contra 12/700, ni una barrita gris donde va una rosa 300. Esos valores están escritos en el HTML del tablero.
3. **Los estados difíciles de provocar quedaron sin ver.** Hojas inferiores, avisos de error, pantallas vacías, esqueletos de carga y mensajes cortos aparecen solo con datos o respuestas especiales. Ahí cayó la mayoría de las 274: unas 20 hojas, 50 avisos, 28 estados vacíos o de resultado y 20 esqueletos.
4. **Faltaban datos.** La base no tenía invitadas, promociones, congelamientos, facturas ni fallas reportadas, así que esas pantallas casi no se miraron.
5. **Algunos tableros se dibujaron después del código.** Por ejemplo, el acceso y el inicio de clientas se volvieron a exportar el 29 de noviembre (follow-up 297). Lo que cambió en `design/` después de programar una pantalla no se revisó a propósito.
6. **Se anotó solo lo confirmado en una captura.** Lo que el agente revisor marcó y no se vio en una captura quedó «por confirmar» y nadie lo retomó.

## Cómo hacerlo la próxima vez

### Antes de empezar

- **Inventario completo.** Una fila por tablero, con su pantalla y estado en el código, para cada app y equipo. Se genera con `docs/design/redesign/kit/coverage.cjs`. Ningún tablero queda sin dueño, y los que no se encuentran se anotan aparte.
- **Lista de exclusiones escrita:** las decisiones de la dueña, las filas «se queda así» de auditorías anteriores y los datos de ejemplo. Cada agente la recibe, para no proponer cambios ya decididos.
- **Cambios del diseño desde la última implementación.** Hay que revisar `git log -- design/` desde que se programó cada pantalla: un tablero re-exportado se compara completo otra vez.

### Comparación: el HTML del tablero contra el código

- **Todos los tableros, no una muestra.** Un agente por área de unos 50 a 90 tableros, todos en paralelo. Cada uno recorre tablero por tablero y anota qué no encontró.
- **Valores exactos.** Texto, color en hex, contra los tokens de `design/system/tokens.json`, tamaño y peso de letra, márgenes, radio, ícono, ilustración y columnas en tablet. Cada diferencia cita el fragmento del tablero y la línea del código.
- **Todos los estados de cada pantalla:** vacío, carga, error, rechazo, hoja, aviso, mensaje corto y sin conexión, no solo el estado con datos.
- **Un segundo agente verifica cada diferencia**, sin saber lo que concluyó el primero y con la orden de refutarla. En la auditoría final descartó 10 de 284. Lo descartado se anota con su motivo.

### Después: el equipo confirma, no descubre

- **El recorrido en el iPhone, el iPad y Android sirve para confirmar los arreglos y lo que depende de la plataforma:** el texto que se corta en Android, el teclado y las dos columnas en tablet. No reemplaza la comparación del HTML.
- **Datos para cada estado antes del recorrido:** invitadas, promociones, congelamientos, facturas y fallas. Si un estado no tiene datos, se fuerza: se detiene la API, se la hace lenta o se responde con el código de rechazo.
- **El informe dice qué quedó sin cubrir**, y cada punto queda en el backlog con su dueño. Un «no verificado» sin seguimiento es un error que se va a escapar.

### Arreglos

- **Agrupar por pieza compartida antes de arreglar.** La mayoría de las diferencias se repetían en una pieza común: hojas, avisos, estados vacíos, esqueletos, filas y botones de reintentar. Se arregla la pieza una vez y luego cada pantalla que la usa.
- **Un commit por diferencia, con su prueba.** Al final, otro agente revisa cada diferencia contra el código ya integrado.

## Costo

La comparación completa usó 32 agentes durante unos 17 minutos y consumió bastantes créditos; los arreglos, mucho más. Para no quedarse sin créditos a mitad de camino:

- Hacerla por tandas, por ejemplo una app por vez.
- Comparar al terminar cada lote del rediseño, no una sola vez al final.
