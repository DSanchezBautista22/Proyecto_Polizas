// frontend/src/App.jsx
import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { ValidationContext } from './ValidationContext';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import './index.css';

const API_URL = 'http://localhost:3000/polizas';
const API_STATS = 'http://localhost:3000/estadisticas';

function App() {
  const regex = useContext(ValidationContext);
  const [polizas, setPolizas] = useState([]);
  const [estadisticas, setEstadisticas] = useState(null);
  const [form, setForm] = useState({
    id_poliza: '', vigencia: '', matricula: '', edad_coche: '',
    edad_tomador: '', cilindrada: '', cilindros: '', transmision: 'Manual',
    comb_electrico: 'Combustión', peso: '', siniestro: 0
  });
  const [isEditing, setIsEditing] = useState(false);
  const [filtroStats, setFiltroStats] = useState({ transmision: '', comb_electrico: '', siniestro: '' });

  useEffect(() => {
    cargarPolizas();
    cargarEstadisticas();
  }, [filtroStats]);

  const cargarPolizas = async () => {
    const { data } = await axios.get(API_URL);
    setPolizas(data);
  };

  const cargarEstadisticas = async () => {
    const params = new URLSearchParams(filtroStats).toString();
    const { data } = await axios.get(`${API_STATS}?${params}`);
    setEstadisticas(data);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const validarFormulario = () => {
    if (!regex.id_poliza.test(form.id_poliza)) return alert("El identificador debe tener formato IDXXXXX.");
    if (!regex.matricula.test(form.matricula)) return alert("La matrícula debe tener 4 números y 3 letras (ej: 1234BCD).");
    if (Object.values(form).some(x => x === '')) return alert("Todos los campos son obligatorios.");
    if (form.vigencia < 1 || form.vigencia > 21) return alert("Los meses de vigencia deben ser mínimo 1 y máximo 21.");
    if (form.edad_coche < 0 || form.edad_coche > 10) return alert("La edad del coche debe estar entre 0 y 10.");
    if (form.edad_tomador < 18 || form.edad_tomador > 90) return alert("El usuario debe tener entre 18 y 90 años.");
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validarFormulario()) return;

    const payload = {
        ...form,
        vigencia: Number(form.vigencia), edad_coche: Number(form.edad_coche),
        edad_tomador: Number(form.edad_tomador), cilindrada: Number(form.cilindrada),
        cilindros: Number(form.cilindros), peso: Number(form.peso), siniestro: Number(form.siniestro)
    };

    if (isEditing) {
        await axios.put(`${API_URL}/${form.id_poliza}`, payload);
    } else {
        await axios.post(API_URL, payload);
    }
    
    setForm({ id_poliza: '', vigencia: '', matricula: '', edad_coche: '', edad_tomador: '', cilindrada: '', cilindros: '', transmision: 'Manual', comb_electrico: 'Combustión', peso: '', siniestro: 0 });
    setIsEditing(false);
    cargarPolizas();
    cargarEstadisticas();
  };

  const editarPoliza = (p) => {
    setForm(p);
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const borrarPoliza = async (id) => {
    if(window.confirm(`¿Seguro que desea eliminar la póliza ${id}?`)) {
        await axios.delete(`${API_URL}/${id}`);
        cargarPolizas();
        cargarEstadisticas();
    }
  };

  // Preparar datos para el gráfico de "quesito"
  const chartData = estadisticas ? [
    { name: 'Con Siniestro', value: parseFloat(estadisticas.pct_siniestro) },
    { name: 'Sin Siniestro', value: 100 - parseFloat(estadisticas.pct_siniestro) }
  ] : [];

  // Colores corporativos para el gráfico: Rojo Línea Directa y Verde Éxito
  const COLORS = ['#E3000F', '#027A48'];

  return (
    <>
      <header className="header-top">
        <div className="header-container">
          <div className="logo">Gestor<span>Pólizas</span></div>
          <div className="telefono-asistencia">
            <span>CIFP</span> Avilés
          </div>
        </div>
      </header>

      <main className="main-layout" style={{ maxWidth: '1400px' }}>
        
        {/* --- 4. ESTADÍSTICAS --- */}
        <section className="card-corporativa">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <h2>Panel de Siniestralidad</h2>
            <div className="filtros-header">
                <select onChange={(e) => setFiltroStats({...filtroStats, transmision: e.target.value})}>
                    <option value="">Todas las transmisiones</option>
                    <option value="Manual">Manual</option>
                    <option value="Automática">Automática</option>
                </select>
                <select onChange={(e) => setFiltroStats({...filtroStats, comb_electrico: e.target.value})}>
                    <option value="">Combustión / Eléctrico</option>
                    <option value="Combustión">Combustión</option>
                    <option value="Eléctrico">Eléctrico</option>
                </select>
                <select onChange={(e) => setFiltroStats({...filtroStats, siniestro: e.target.value})}>
                    <option value="">Cualquier Siniestro</option>
                    <option value="1">Con Siniestro</option>
                    <option value="0">Sin Siniestro</option>
                </select>
            </div>
          </div>
          <div className="card-body">
            {estadisticas && (
                <div className="dashboard-grid">
                    
                    {/* Gráfico de Quesito */}
                    <div className="chart-box">
                      <span className="kpi-titulo" style={{marginBottom: 0}}>Distribución de Siniestros</span>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60} /* Esto lo convierte en un donut elegante. Ponlo a 0 si lo prefieres cerrado completo */
                            outerRadius={90}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {chartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value) => `${value.toFixed(2)}%`} />
                          <Legend verticalAlign="bottom" height={36}/>
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Datos numéricos */}
                    <div className="kpi-wrapper">
                        <div className="kpi-box verde">
                            <span className="kpi-titulo">Total Pólizas Activas</span>
                            <span className="kpi-dato">{estadisticas.total}</span>
                        </div>
                        <div className="kpi-box">
                            <span className="kpi-titulo">Media Edad Vehículos</span>
                            <span className="kpi-dato">{estadisticas.media_edad_coche} <span className="kpi-sub">años</span></span>
                        </div>
                        <div className="kpi-box">
                            <span className="kpi-titulo">Edad Media Tomadores</span>
                            <span className="kpi-dato">{estadisticas.media_edad_tomador} <span className="kpi-sub">años</span></span>
                        </div>
                    </div>

                </div>
            )}
          </div>
        </section>

        {/* --- 3. FORMULARIO DE ALTA / MODIFICACIÓN --- */}
        <section className="card-corporativa">
          <div className="card-header">
            <h2>{isEditing ? 'Actualización de Póliza' : 'Alta Manual de Nueva Póliza'}</h2>
          </div>
          <div className="card-body">
            <form onSubmit={handleSubmit}>
                <div className="form-grid">
                    <div className="form-group">
                        <label>ID Póliza</label>
                        <input name="id_poliza" placeholder="IDXXXXX" value={form.id_poliza} onChange={handleChange} disabled={isEditing} required />
                    </div>
                    <div className="form-group">
                        <label>Matrícula</label>
                        <input name="matricula" placeholder="XXXXYYY" value={form.matricula} onChange={handleChange} disabled={isEditing} required />
                    </div>
                    <div className="form-group">
                        <label>Vigencia (meses)</label>
                        <input name="vigencia" type="number" value={form.vigencia} onChange={handleChange} required min="1" max="21" />
                    </div>
                    <div className="form-group">
                        <label>Edad Coche (años)</label>
                        <input name="edad_coche" type="number" value={form.edad_coche} onChange={handleChange} required min="0" max="10" />
                    </div>
                    <div className="form-group">
                        <label>Edad Tomador (años)</label>
                        <input name="edad_tomador" type="number" value={form.edad_tomador} onChange={handleChange} required min="18" max="90" />
                    </div>
                    <div className="form-group">
                        <label>Cilindrada (cc)</label>
                        <input name="cilindrada" type="number" value={form.cilindrada} onChange={handleChange} required />
                    </div>
                    <div className="form-group">
                        <label>Nº Cilindros</label>
                        <input name="cilindros" type="number" value={form.cilindros} onChange={handleChange} required />
                    </div>
                    <div className="form-group">
                        <label>Peso (Kg)</label>
                        <input name="peso" type="number" value={form.peso} onChange={handleChange} required />
                    </div>
                    <div className="form-group">
                        <label>Transmisión</label>
                        <select name="transmision" value={form.transmision} onChange={handleChange}>
                            <option value="Manual">Manual</option>
                            <option value="Automática">Automática</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Combustión / Eléctrico</label>
                        <select name="comb_electrico" value={form.comb_electrico} onChange={handleChange}>
                            <option value="Combustión">Combustión</option>
                            <option value="Eléctrico">Eléctrico</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Siniestro</label>
                        <select name="siniestro" value={form.siniestro} onChange={handleChange}>
                            <option value={0}>0 (No)</option>
                            <option value={1}>1 (Sí)</option>
                        </select>
                    </div>
                </div>

                <div className="action-bar">
                    <button type="submit" className="btn btn-principal">
                        {isEditing ? 'ACTUALIZAR PÓLIZA' : 'DAR DE ALTA PÓLIZA'}
                    </button>
                    {isEditing && (
                        <button type="button" className="btn btn-secundario" onClick={() => {setIsEditing(false); setForm({ id_poliza: '', vigencia: '', matricula: '', edad_coche: '', edad_tomador: '', cilindrada: '', cilindros: '', transmision: 'Manual', comb_electrico: 'Combustión', peso: '', siniestro: 0 })}}>
                            CANCELAR
                        </button>
                    )}
                </div>
            </form>
          </div>
        </section>

        {/* --- 3. CONSULTA TODAS LAS PÓLIZAS --- */}
        <section className="card-corporativa">
          <div className="card-header">
            <h2>Consultar todas las pólizas del sistema</h2>
          </div>
          <div className="table-responsive">
              <table>
                  <thead>
                      <tr>
                          <th>ID Póliza</th>
                          <th>Vigencia</th>
                          <th>Matrícula</th>
                          <th>Edad Coche</th>
                          <th>Edad Tomador</th>
                          <th>Cilindrada</th>
                          <th>Cilindros</th>
                          <th>Transmisión</th>
                          <th>Motor</th>
                          <th>Peso</th>
                          <th>Siniestro</th>
                          <th style={{ textAlign: 'center' }}>Gestión</th>
                      </tr>
                  </thead>
                  <tbody>
                      {polizas.map(p => (
                          <tr key={p.id_poliza}>
                              <td className="td-destacado">{p.id_poliza}</td>
                              <td>{p.vigencia}</td>
                              <td>{p.matricula}</td>
                              <td>{p.edad_coche}</td>
                              <td>{p.edad_tomador}</td>
                              <td>{p.cilindrada}</td>
                              <td>{p.cilindros}</td>
                              <td>{p.transmision}</td>
                              <td>{p.comb_electrico}</td>
                              <td>{p.peso}</td>
                              <td>
                                  <span className={`pildora ${p.siniestro === 1 ? 'roja' : 'verde'}`}>
                                      {p.siniestro === 1 ? 'SÍ' : 'NO'}
                                  </span>
                              </td> 
                              <td>
                                  <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                                      <button className="btn-icon" onClick={() => editarPoliza(p)} title="Editar póliza">
                                          Editar
                                      </button>
                                      <button className="btn-icon danger" onClick={() => borrarPoliza(p.id_poliza)} title="Eliminar póliza">
                                          Borrar
                                      </button>
                                  </div>
                              </td>
                          </tr>
                      ))}
                      {polizas.length === 0 && (
                          <tr>
                              <td colSpan="12" style={{ textAlign: 'center', padding: '40px' }}>
                                  No existen expedientes que mostrar.
                              </td>
                          </tr>
                      )}
                  </tbody>
              </table>
          </div>
        </section>

      </main>
    </>
  );
}

export default App;