const express = require('express');
const redis = require('redis');
const responseTime = require('response-time');
const fs = require('fs');

const app = express();
const port = 3000;

const TABLAS_VALIDAS = ['clientes', 'productos', 'pedidos', 'detalle_pedido'];

const CAMPOS_CLAVE = {
    clientes: 'cedula',
    productos: 'codigo',
    pedidos: 'codigo',
    detalle_pedido: 'codigo'
};


const client = redis.createClient({
    url: 'redis://localhost:6379'
});

client.on('error', (err) => console.log('Error en Redis Client:', err));
client.on('connect', () => console.log('Conectado a Redis correctamente'));


app.use(express.json());
app.use(responseTime());


app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});


const conectarRedis = async () => {
    try {
        await client.connect();
        console.log('Redis listo para recibir comandos');
    } catch (error) {
        console.error('Error al conectar a Redis:', error.message);
        process.exit(1);
    }
};



app.get('/', (req, res) => {
    res.json({
        api: 'TecnoMega API',
        version: '1.0.0',
        descripcion: 'API REST para compra/venta de productos tecnológicos',
        endpoints: {
            seed: 'POST /seed - Cargar datos desde JSON',
            listar: 'GET /:tabla - Listar todos los registros',
            obtener: 'GET /:tabla/:id - Obtener un registro',
            crear: 'POST /:tabla - Crear un registro'
        },
        tablas: TABLAS_VALIDAS
    });
});


app.post('/seed', async (req, res) => {
    const inicioTiempo = Date.now();

    try {
        const data = fs.readFileSync('./data/tecnomega.json', 'utf-8');
        const tecnomegaData = JSON.parse(data);

        let totalInsertados = 0;
        const resumen = {};

        for (const tabla of TABLAS_VALIDAS) {
            if (tecnomegaData[tabla] && Array.isArray(tecnomegaData[tabla])) {
                const registros = tecnomegaData[tabla];
                const campoKey = CAMPOS_CLAVE[tabla];

                for (const registro of registros) {
                    const key = `${tabla}:${registro[campoKey]}`;

                    await client.set(key, JSON.stringify(registro));

                    await client.sAdd(`${tabla}:index`, registro[campoKey]);

                    totalInsertados++;
                }

                resumen[tabla] = registros.length;
            }
        }

        const tiempoTotal = Date.now() - inicioTiempo;

        res.status(201).json({
            success: true,
            message: 'Datos cargados correctamente en Redis',
            totalInsertados,
            resumen,
            tiempoProcesamiento: `${tiempoTotal}ms`
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});


app.post('/:tabla', async (req, res) => {
    try {
        const { tabla } = req.params;
        const registro = req.body;

        if (!TABLAS_VALIDAS.includes(tabla)) {
            return res.status(400).json({
                success: false,
                error: `Tabla no válida. Use: ${TABLAS_VALIDAS.join(', ')}`
            });
        }

        const campoKey = CAMPOS_CLAVE[tabla];

        if (!registro[campoKey]) {
            return res.status(400).json({
                success: false,
                error: `El campo '${campoKey}' es obligatorio para la tabla '${tabla}'`
            });
        }

        const id = registro[campoKey];
        const key = `${tabla}:${id}`;

        await client.set(key, JSON.stringify(registro));

        await client.sAdd(`${tabla}:index`, id);

        res.status(201).json({
            success: true,
            message: `Registro guardado en ${tabla}`,
            key,
            registro
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.get('/:tabla/:id', async (req, res) => {
    try {
        const { tabla, id } = req.params;

        if (!TABLAS_VALIDAS.includes(tabla)) {
            return res.status(400).json({
                success: false,
                error: `Tabla no válida. Use: ${TABLAS_VALIDAS.join(', ')}`
            });
        }

        const key = `${tabla}:${id}`;

        const resultado = await client.get(key);

        if (resultado) {
            res.json({
                success: true,
                tabla,
                id,
                data: JSON.parse(resultado)
            });
        } else {
            res.status(404).json({
                success: false,
                error: `Registro no encontrado: ${key}`
            });
        }

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});


app.get('/:tabla', async (req, res) => {
    try {
        const { tabla } = req.params;

        if (!TABLAS_VALIDAS.includes(tabla)) {
            return res.status(400).json({
                success: false,
                error: `Tabla no válida. Use: ${TABLAS_VALIDAS.join(', ')}`
            });
        }

        const ids = await client.sMembers(`${tabla}:index`);

        if (ids.length === 0) {
            return res.json({
                success: true,
                tabla,
                total: 0,
                data: [],
                mensaje: 'No hay registros. Ejecute POST /seed primero.'
            });
        }

        const registros = [];
        for (const id of ids) {
            const resultado = await client.get(`${tabla}:${id}`);
            if (resultado) {
                registros.push(JSON.parse(resultado));
            }
        }

        res.json({
            success: true,
            tabla,
            total: registros.length,
            data: registros
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.delete('/:tabla/:id', async (req, res) => {
    try {
        const { tabla, id } = req.params;

        if (!TABLAS_VALIDAS.includes(tabla)) {
            return res.status(400).json({
                success: false,
                error: `Tabla no válida. Use: ${TABLAS_VALIDAS.join(', ')}`
            });
        }

        const key = `${tabla}:${id}`;

        const existe = await client.get(key);

        if (!existe) {
            return res.status(404).json({
                success: false,
                error: `Registro no encontrado: ${key}`
            });
        }

        await client.del(key);


        await client.sRem(`${tabla}:index`, id);

        res.json({
            success: true,
            message: `Registro eliminado: ${key}`
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.put('/:tabla/:id', async (req, res) => {
    try {
        const { tabla, id } = req.params;
        const nuevosDatos = req.body;

        if (!TABLAS_VALIDAS.includes(tabla)) {
            return res.status(400).json({
                success: false,
                error: `Tabla no válida. Use: ${TABLAS_VALIDAS.join(', ')}`
            });
        }

        const key = `${tabla}:${id}`;

        const existente = await client.get(key);

        if (!existente) {
            return res.status(404).json({
                success: false,
                error: `Registro no encontrado: ${key}`
            });
        }

        const registroActual = JSON.parse(existente);
        const registroActualizado = { ...registroActual, ...nuevosDatos };

        await client.set(key, JSON.stringify(registroActualizado));

        res.json({
            success: true,
            message: `Registro actualizado: ${key}`,
            data: registroActualizado
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint no encontrado',
        endpoints_disponibles: {
            seed: 'POST /seed',
            listar: 'GET /:tabla',
            obtener: 'GET /:tabla/:id',
            crear: 'POST /:tabla',
            actualizar: 'PUT /:tabla/:id',
            eliminar: 'DELETE /:tabla/:id'
        }
    });
});

conectarRedis().then(() => {
    app.listen(port, () => {
        console.log(`  TecnoMega API corriendo en puerto ${port}`);
        console.log(`  http://localhost:${port}`);
    });
});
