import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import AddExperience from "./AddExperience";
import ExperienceList from "./ExperienceList";
import Grafica from "./Grafica";
import UpgradePlan from "./UpgradePlan";
import Mapa from "./Mapa";
import Icon from "./Icon";
import { getExperienciasByUserThunk } from "../redux/features/experiences/experienceThunk";
import { logout } from "../redux/features/user/userSlice";
import { toast } from "react-toastify";
import { hasAvailableSpots, useAvailability } from "../utils/availability";
import "../styles/Dashboard.css";

const Dashboard = () => { 
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.userSlice);
  const { ownList: stored, ownLoading: loading, ownError: error } = useSelector((s) => s.experienciasSlice);
  const list = useAvailability(stored);
  const [filtroFecha, setFiltroFecha] = useState("all");

  useEffect(() => {
    if (user?.role === "creator") {
      dispatch(getExperienciasByUserThunk());
    }
  }, [dispatch, user?.role, user?.id, user?._id]);

  const markersData = list
    .filter(exp => (exp.geo?.lat && exp.geo?.lng) || (exp.latitude && exp.longitude))
    .map(exp => ({
      lat: Number(exp.geo?.lat ?? exp.latitude),
      lng: Number(exp.geo?.lng ?? exp.longitude),
      titulo: exp.title,
      contenido: `${exp.category?.name || "Sin categoría"} • USD ${exp.price}`,
    }));

  const now = new Date();
  const weekAgo = new Date(now);
  weekAgo.setDate(now.getDate() - 7);
  const monthAgo = new Date(now);
  monthAgo.setMonth(now.getMonth() - 1);
  const createdSince = (exp, start) => {
    const created = new Date(exp.createdAt || exp.date);
    return created >= start && created <= now;
  };
  const experienciasFiltradas = filtroFecha === "all"
    ? list
    : list.filter(exp => createdSince(exp, filtroFecha === "week" ? weekAgo : monthAgo));

  const byCategory = new Map();
  const byMonth = new Map();
  let disponibles = 0;
  for (const exp of list) {
    const category = exp.category?.name || "Sin categoría";
    byCategory.set(category, (byCategory.get(category) || 0) + 1);
    if (!hasAvailableSpots(exp)) continue;
    disponibles++;
    const date = new Date(exp.date);
    const month = new Date(date.getFullYear(), date.getMonth(), 1).getTime();
    byMonth.set(month, (byMonth.get(month) || 0) + exp.availableSpots * exp.price);
  }
  const months = [...byMonth.keys()].sort((a, b) => a - b);
  const labelsMeses = months.map(month => new Date(month).toLocaleDateString("es-UY", {
    month: "short", year: "numeric"
  }));
  const datosIngresos = months.map(month => byMonth.get(month));

  const handleLogout = () => {
    dispatch(logout());
    toast.info("Sesión cerrada correctamente");
    navigate("/login");
  };

  const totalExperiencias = list.length;
  const showStats = !loading && !error;
  const experienciasEstaSemana = list.filter(exp => createdSince(exp, weekAgo)).length;
  const ingresoTotal = datosIngresos.reduce((sum, total) => sum + total, 0);

  if (user?.role !== "creator") {
    return (
      <div className="dashboard-container">
        <div className="alert-warning" role="alert">
          Solo los creadores pueden acceder al dashboard
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="dashboard-header-content">
          <div className="header-text">
            <p className="dashboard-eyebrow">PANEL DEL CREADOR</p>
            <h1>Tu espacio de experiencias</h1>
            <p>Gestioná tus publicaciones y seguí su desempeño.</p>
          </div>
          
          <div className="dashboard-header-actions">
            <div className="dashboard-user-info">
              <span className="dashboard-user-icon"><Icon name="user" size={20} /></span>
              <div className="dashboard-user-details">
                <p className="dashboard-user-name">{user?.name || user?.email}</p>
                <p className="dashboard-user-role">
                  {user?.plan === "premium" ? "Premium" : "Plus"}
                </p>
              </div>
            </div>
            <button type="button" className="dashboard-btn-logout" onClick={handleLogout}>
              <Icon name="logout" size={16} />
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <section className="dashboard-stats" aria-label="Resumen del negocio">
        <div className="dashboard-stat-card">
          <div className="dashboard-stat-icon"><Icon name="compass" size={22} /></div>
          <div className="stat-content">
            <h3>{showStats ? totalExperiencias : "—"}</h3>
            <p>Experiencias{showStats && ` · ${disponibles} disponibles`}</p>
          </div>
        </div>
        
        <div className="dashboard-stat-card">
          <div className="dashboard-stat-icon"><Icon name="calendar" size={22} /></div>
          <div className="stat-content">
            <h3>{showStats ? experienciasEstaSemana : "—"}</h3>
            <p>Nuevas esta semana</p>
          </div>
        </div>
        
        <div className="dashboard-stat-card dashboard-revenue-card">
          <div className="dashboard-stat-icon"><Icon name="tag" size={22} /></div>
          <div className="stat-content">
            <h3>{showStats ? `USD ${ingresoTotal.toLocaleString("es-UY", { maximumFractionDigits: 2 })}` : "—"}</h3>
            <p>Ingresos potenciales · cupos libres</p>
          </div>
        </div>
        
        <div className="dashboard-stat-card">
          <div className="dashboard-stat-icon"><Icon name="location" size={22} /></div>
          <div className="stat-content">
            <h3>{showStats ? markersData.length : "—"}</h3>
            <p>Con ubicación</p>
          </div>
        </div>
      </section>

      {showStats && markersData.length > 0 && (
        <div className="dashboard-section">
          <div className="section-header">
            <div>
              <h2>Mapa de experiencias</h2>
              <p className="section-subtitle">Ubicaciones en Uruguay</p>
            </div>
            <p className="section-subtitle">
              {markersData.length} {markersData.length === 1 ? "experiencia" : "experiencias"}
            </p>
          </div>
          
          <div className="map-container">
            <Mapa markersData={markersData} />
          </div>
        </div>
      )}

      {showStats && totalExperiencias > 0 && (
        <div className="dashboard-section">
          <div className="section-header">
            <div>
              <h2>Rendimiento</h2>
              <p className="section-subtitle">Una vista general de tu actividad</p>
            </div>
          </div>
          
          <div className="charts-grid">
            <div className="chart-container">
              <h3 className="chart-title">Experiencias por categoría</h3>
              <Grafica 
                etiquetas={[...byCategory.keys()]}
                datos={[...byCategory.values()]}
              />
            </div>
            
            <div className="chart-container">
              <h3 className="chart-title">Ingresos potenciales por mes</h3>
              <Grafica
                label="USD"
                etiquetas={labelsMeses}
                datos={datosIngresos}
              />
            </div>
          </div>
        </div>
      )}

      <div className="dashboard-two-columns">
        <div className="dashboard-section" id="nueva-experiencia">
          <div className="section-header">
            <div>
              <h2>Nueva experiencia</h2>
              <p className="section-subtitle">Publicá una propuesta para viajeros</p>
            </div>
            <p className="section-subtitle">
              {user?.plan === "premium" ? "Premium · Experiencias ilimitadas" : "Plus · Hasta 10 experiencias"}
            </p>
          </div>
          
          <AddExperience />
        </div>

        <div className="dashboard-section-sticky">
          <UpgradePlan />
        </div>
      </div>

      <div className="dashboard-section" id="mis-experiencias">
        <div className="section-header">
          <div>
            <h2>Mis experiencias</h2>
            <p className="section-subtitle">Administrá tus publicaciones y disponibilidad</p>
          </div>
          
          <div className="filter-controls">
            <span className="filter-label">Filtrar por fecha de creación</span>
            <div className="filter-buttons">
              <button
                type="button"
                className={`filter-btn ${filtroFecha === "week" ? "active" : ""}`}
                onClick={() => setFiltroFecha("week")}
              >
                Última semana
              </button>
              <button
                type="button"
                className={`filter-btn ${filtroFecha === "month" ? "active" : ""}`}
                onClick={() => setFiltroFecha("month")}
              >
                Último mes
              </button>
              <button
                type="button"
                className={`filter-btn ${filtroFecha === "all" ? "active" : ""}`}
                onClick={() => setFiltroFecha("all")}
              >
                Todo
              </button>
            </div>
            
            <div className="filter-result-count">
              Mostrando <strong>{experienciasFiltradas.length}</strong> de <strong>{totalExperiencias}</strong> experiencias
            </div>
          </div>
        </div>

        {loading ? (
          <p className="section-loading" role="status">Cargando experiencias...</p>
        ) : error ? (
          <p className="alert-error" role="alert">{error}</p>
        ) : experienciasFiltradas.length > 0 ? (
          <ExperienceList 
            showAll={false} 
            mine={true}
            experiences={experienciasFiltradas}
          />
        ) : (
          <div className="dashboard-empty-state">
            <div className="empty-icon"><Icon name="compass" size={30} /></div>
            <h3>No hay experiencias para mostrar</h3>
            <p>
              {filtroFecha === "all" 
                ? "No tienes experiencias creadas aún"
                : `No hay experiencias creadas en ${filtroFecha === "week" ? "la última semana" : "el último mes"}`
              }
            </p>
            {filtroFecha !== "all" && (
              <button 
                type="button"
                className="btn-reset-filter"
                onClick={() => setFiltroFecha("all")}
              >
                Ver todas mis experiencias
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
