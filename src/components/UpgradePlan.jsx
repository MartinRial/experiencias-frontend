import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { upgradePlanThunk } from "../redux/features/user/userThunk";
import { toast } from "react-toastify";
import Icon from "./Icon";
import "../styles/UpgradePlan.css";

const UpgradePlan = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.userSlice);
  const { ownList: list } = useSelector((state) => state.experienciasSlice);
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  const isPremium = user.plan === "premium";
  const currentLimit = 10;
  const currentCount = list?.length || 0;
  const percentage = Math.min((currentCount / currentLimit) * 100, 100);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      await dispatch(upgradePlanThunk()).unwrap();
      toast.success("¡Plan actualizado a Premium exitosamente!");
    } catch (error) {
      toast.error(`Error al cambiar de plan: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="upgrade-plan-container">
      {/* HEADER */}
      <div className="plan-header">
        <h3 className="plan-title">
          {isPremium ? "Plan Premium" : "Tu plan actual"}
        </h3>
        <span className={`plan-badge ${isPremium ? "premium" : "free"}`}>
          {isPremium ? "PREMIUM" : "PLUS"}
        </span>
      </div>

      {/* CONTENIDO */}
      {isPremium ? (
        <div className="premium-message">
          <div className="premium-icon"><Icon name="compass" size={28} /></div>
          <p className="premium-text">
            ¡Disfrutás de tu plan <strong>Premium</strong> sin límites!
          </p>
          <div className="premium-features">
            <div className="feature"><Icon name="compass" size={17} />Experiencias ilimitadas</div>
            <div className="feature"><Icon name="users" size={17} />Soporte prioritario</div>
            <div className="feature"><Icon name="calendar" size={17} />Estadísticas avanzadas</div>
          </div>
        </div>
      ) : (
        <>
          {/* PROGRESO */}
          <div className="plan-progress">
            <div className="progress-header">
              <span className="progress-label">Experiencias usadas</span>
              <span className="progress-count">
                {currentCount} / {currentLimit}
              </span>
            </div>
            <div
              className="progress-bar-container"
              role="progressbar"
              aria-label="Experiencias usadas"
              aria-valuenow={Math.min(currentCount, currentLimit)}
              aria-valuemin={0}
              aria-valuemax={currentLimit}
            >
              <div 
                className={`progress-bar-fill${percentage >= 80 ? " is-warning" : ""}`}
                style={{ width: `${percentage}%` }}
              />
            </div>
            {percentage >= 80 && (
              <p className="progress-warning">
                Estás cerca del límite. Actualizá a Premium para publicar sin límite.
              </p>
            )}
          </div>

          {/* COMPARACIÓN DE PLANES */}
          <div className="plans-comparison">
            <div className="comparison-row">
              <span className="comparison-label"><Icon name="compass" size={16} />Experiencias</span>
              <div className="comparison-values">
                <span className="current-value">{currentLimit}</span>
                <span className="arrow">→</span>
                <span className="premium-value">Ilimitadas</span>
              </div>
            </div>
            <div className="comparison-row">
              <span className="comparison-label"><Icon name="calendar" size={16} />Estadísticas</span>
              <div className="comparison-values">
                <span className="current-value">Básicas</span>
                <span className="arrow">→</span>
                <span className="premium-value">Avanzadas</span>
              </div>
            </div>
            <div className="comparison-row">
              <span className="comparison-label"><Icon name="users" size={16} />Soporte</span>
              <div className="comparison-values">
                <span className="current-value">Estándar</span>
                <span className="arrow">→</span>
                <span className="premium-value">Prioritario</span>
              </div>
            </div>
          </div>

          {/* BOTÓN DE UPGRADE */}
          <button
            onClick={handleUpgrade}
            disabled={loading}
            className="btn-upgrade"
          >
            {loading ? (
              <>
                <span className="spinner"></span>
                Actualizando...
              </>
            ) : (
              <>
                Cambiar a Premium
              </>
            )}
          </button>

          <p className="upgrade-note">
            El cambio se aplica al instante.
          </p>
        </>
      )}
    </div>
  );
};

export default UpgradePlan;
