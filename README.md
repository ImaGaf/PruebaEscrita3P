## Autor
- **Nombre:** Oswaldo Tipán

## Instalacion

```bash
npm install
```

## Ejecucion

```bash
# Produccion
npm start

# Desarrollo (con nodemon)
npm run dev
```

La API correra en: `http://localhost:3000`

## Modelo de Datos

Se manejan 4 colecciones (tablas) en Redis:

| Tabla | Campo Clave | Campos |
|-------|-------------|--------|
| clientes | cedula | cedula, nombres, email, telefono, edad, genero |
| productos | codigo | codigo, nombre, categoria, precio, stock |
| pedidos | codigo | codigo, clienteId, fecha, subtotal, iva, total, estado |
| detalle_pedido | codigo | codigo, pedidoId, productoId, cantidad, detalle, precioUnit |
