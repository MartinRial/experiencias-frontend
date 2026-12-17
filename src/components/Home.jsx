import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, useNavigate } from "react-router-dom";
import ExperienceList from "./ExperienceList";
import Icon from "./Icon";
import { getExperienciasThunk } from "../redux/features/experiences/experienceThunk";
import { logout } from "../redux/features/user/userSlice";
import { hasAvailableSpots, useAvailability } from "../utils/availability";
import { toast } from "react-toastify";
import "../styles/Home.css";

const Home = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.userSlice);
  const { list, loading, error } = useSelector((s) => s.experienciasSlice);
  const experiences = useAvailability(list);

  useEffect(() => {
    dispatch(getExperienciasThunk());
  }, [dispatch]);

  const handleLogout = () => {
    dispatch(logout());
    toast.info("Sesión cerrada correctamente");
    navigate("/login");
  };

  // Calcular estadísticas del usuario
  const totalExperiencias = loading || error ? "—" : experiences.length;
  const experienciasDisponibles = loading || error || experiences.some(exp => exp.availableSpots == null)
    ? "—"
    : experiences.filter(hasAvailableSpots).length;

  return (
    <div className="home-container" id="home-top">
      <div className="home-header">
        <div className="header-content">
          <NavLink className="home-brand" to="/home" aria-label="Experiencias UY, inicio">
            <span className="home-brand-icon"><Icon name="uruguayCompass" size={25} /></span>
            <span>Experiencias <span className="home-brand-uy">UY</span></span>
          </NavLink>

          <nav className="home-nav" aria-label="Navegación principal">
            <NavLink to="/home" end className={({ isActive }) => `home-nav-link${isActive ? " active" : ""}`}>
              <Icon name="compass" size={17} />
              Explorar
            </NavLink>
            <NavLink to="/mis-reservas" className={({ isActive }) => `home-nav-link${isActive ? " active" : ""}`}>
              <Icon name="calendar" size={17} />
              Mis reservas
            </NavLink>
          </nav>

          <div className="header-actions">
            <div className="user-info">
              <span className="user-icon"><Icon name="user" size={19} /></span>
              <div className="user-details">
                <p className="user-name">{user?.name || user?.email}</p>
                <p className="user-role">Viajero</p>
              </div>
            </div>
            <button type="button" className="btn-logout" onClick={handleLogout}>
              <Icon name="logout" size={16} />
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>

      <main className="home-main">
        <section className="home-hero" aria-labelledby="home-title">
          <div className="home-hero-copy">
            <p className="hero-eyebrow">EXPERIENCIAS AUTÉNTICAS · URUGUAY</p>
            <h1 id="home-title">Uruguay se vive mejor <em>en primera persona.</em></h1>
            <p>Descubrí lugares, sabores y momentos únicos. Elegí tu próxima experiencia y hacela inolvidable.</p>
            <a className="hero-link" href="#experiencias">
              Explorar experiencias
              <Icon name="compass" size={17} />
            </a>
          </div>
          <div className="home-hero-art" aria-hidden="true">
            <div className="hero-orbit" />
            <div className="hero-map-pin"><Icon name="location" size={38} /></div>
            <div className="hero-destination"><Icon name="compass" size={16} /> De norte a sur</div>
          </div>
        </section>

        <section className="home-stats" aria-label="Resumen de experiencias">
          <div className="stat-card">
            <div className="stat-icon"><Icon name="compass" size={22} /></div>
            <div className="stat-content">
              <h3>{totalExperiencias}</h3>
              <p>Experiencias para descubrir</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon"><Icon name="users" size={22} /></div>
            <div className="stat-content">
              <h3>{experienciasDisponibles}</h3>
              <p>Con cupos disponibles</p>
            </div>
          </div>
        </section>

        <section className="home-section" id="experiencias" aria-label="Catálogo de experiencias">
          <ExperienceList showAll experiences={experiences} />
        </section>
      </main>
    </div>
  );
};

export default Home;
