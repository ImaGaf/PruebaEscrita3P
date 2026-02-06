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

## Endpoints

### 1. Carga Masiva (POST /seed)
Carga los datos desde `data/tecnomega.json` a Redis.

```
POST http://localhost:3000/seed
```

### 2. Crear Registro (POST /:tabla)
Guarda un nuevo registro en la tabla especificada.

```
POST http://localhost:3000/productos
Content-Type: application/json

{
  "codigo": "PROD011",
  "nombre": "Tablet Samsung Galaxy Tab",
  "categoria": "Tablets",
  "precio": 599.99,
  "stock": 20
}
```

### 3. Obtener Un Registro (GET /:tabla/:id)
Obtiene un registro especifico por su ID.

```
GET http://localhost:3000/productos/PROD001
```


### 4. Listar Todos los Registros (GET /:tabla)
Lista todos los registros de una tabla.

```
GET http://localhost:3000/clientes
```

### 5. Actualizar Registro (PUT /:tabla/:id)
Actualiza un registro existente.

```
PUT http://localhost:3000/productos/PROD001
Content-Type: application/json

{
  "stock": 30,
  "precio": 849.99
}
```

### 6. Eliminar Registro (DELETE /:tabla/:id)
Elimina un registro de la tabla.

```
DELETE http://localhost:3000/productos/PROD001
```

## Middlewares Implementados

1. **express.json()** - Parseo de JSON en requests
2. **response-time** - Header `X-Response-Time` con tiempo de respuesta
3. **Logger personalizado** - Muestra timestamp, metodo y URL en consola

