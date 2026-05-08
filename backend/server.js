// backend/server.js
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json()); // Para parsear el body en JSON

const dataPath = path.join(__dirname, 'seguros.json');

// Función auxiliar para leer los datos
const leerDatos = () => {
    const data = fs.readFileSync(dataPath, 'utf-8');
    return JSON.parse(data);
};

// Función auxiliar para guardar los datos
const guardarDatos = (data) => {
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
};

// ---------------- ENDPOINTS ----------------

// GET /polizas - Devuelve el listado
app.get('/polizas', (req, res) => {
    res.json(leerDatos());
});

// GET /estadisticas - Calcula estadísticas en el backend
app.get('/estadisticas', (req, res) => {
    const { transmision, comb_electrico, siniestro } = req.query;
    let datos = leerDatos();

    // Aplicar filtros
    if (transmision) datos = datos.filter(d => d.transmision === transmision);
    if (comb_electrico) datos = datos.filter(d => d.comb_electrico === comb_electrico);
    if (siniestro) datos = datos.filter(d => d.siniestro.toString() === siniestro);

    const total = datos.length;
    if (total === 0) return res.json({ total: 0, pct_siniestro: 0, media_edad_coche: 0, media_edad_tomador: 0 });

    const conSiniestro = datos.filter(d => d.siniestro === 1).length;
    const sumaEdadCoche = datos.reduce((acc, curr) => acc + curr.edad_coche, 0);
    const sumaEdadTomador = datos.reduce((acc, curr) => acc + curr.edad_tomador, 0);

    res.json({
        total,
        pct_siniestro: ((conSiniestro / total) * 100).toFixed(2),
        media_edad_coche: (sumaEdadCoche / total).toFixed(2),
        media_edad_tomador: (sumaEdadTomador / total).toFixed(2)
    });
});

// GET /polizas/:id_poliza - Detalle de una póliza
app.get('/polizas/:id_poliza', (req, res) => {
    const datos = leerDatos();
    const poliza = datos.find(p => p.id_poliza === req.params.id_poliza);
    poliza ? res.json(poliza) : res.status(404).send('Póliza no encontrada');
});

// POST /polizas - Alta de nueva póliza
app.post('/polizas', (req, res) => {
    const datos = leerDatos();
    const nuevaPoliza = req.body;
    datos.push(nuevaPoliza);
    guardarDatos(datos);
    res.status(201).json(nuevaPoliza);
});

// PUT /polizas/:id_poliza - Modifica una póliza
app.put('/polizas/:id_poliza', (req, res) => {
    const datos = leerDatos();
    const index = datos.findIndex(p => p.id_poliza === req.params.id_poliza);
    
    if (index !== -1) {
        // Evitar que modifiquen ID o matrícula [cite: 40]
        const polizaActualizada = { 
            ...req.body, 
            id_poliza: datos[index].id_poliza, 
            matricula: datos[index].matricula 
        };
        datos[index] = polizaActualizada;
        guardarDatos(datos);
        res.json(polizaActualizada);
    } else {
        res.status(404).send('Póliza no encontrada');
    }
});

// DELETE /polizas/:id_poliza - Elimina una póliza
app.delete('/polizas/:id_poliza', (req, res) => {
    let datos = leerDatos();
    const polizasFiltradas = datos.filter(p => p.id_poliza !== req.params.id_poliza);
    
    if (datos.length !== polizasFiltradas.length) {
        guardarDatos(polizasFiltradas);
        res.send('Póliza eliminada');
    } else {
        res.status(404).send('Póliza no encontrada');
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Servidor backend corriendo en http://localhost:${PORT}`);
});