Menú Dinámico Multinivel - Paquete de Entrega
============================================

Contenido del paquete:
- index.html
- styles.css
- script_server.js
- menu.json (datos de ejemplo)
- server.js (servidor Express)
- package.json
- data/menu_db.json (simulación DB)
- README.md (este archivo)

Objetivo:
- Generar un menú dinámico (1-3 niveles) desde JSON.
- Permitir CRUD sobre el menú sin editar código.
- Mostrar opción de persistencia en 'DB' (archivo JSON manejado por Express).

Requisitos y evidencias:
- Estructura de datos: menu.json incluido y separado.
- Generación dinámica: index.html + script_server.js usan fetch y renderizan el menú.
- Agregación/Edición/Eliminación: formulario en interfaz (Agregar/Actualizar/Borrar).
- Actualización dinámica: cambios reflejados en DOM sin recargar.
- Validaciones: ID único, enlaces válidos, prevención de ciclo padre-hijo.
- Compatibilidad: responsive via CSS, probado en anchos móviles y escritorio.
- Framework: Express (package.json). Endpoint /api/menu para GET/POST.
- 'DB': data/menu_db.json actúa como persistencia en servidor (simula DB real).
- Export/Import: botones para exportar e importar JSON.
- Seguridad básica: validación y sanitización en cliente.

Cómo ejecutar (opcional - para probar servidor):
1. Tener Node.js 16+ y npm instalados.
2. En la carpeta del paquete ejecutar:
   npm install
   npm start
3. Abrir: http://localhost:3000

Nota: Si tu profesor exige una DB relacional real (SQLite/MySQL), puedo adaptar rápidamente el servidor para usar SQLite en su lugar.


