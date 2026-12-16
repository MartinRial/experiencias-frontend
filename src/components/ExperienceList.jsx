import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import Spinner from "./Spinner";
import {
  updateExperienciaThunk,
  deleteExperienciaThunk,
} from "../redux/features/experiences/experienceThunk";
import { createBookingThunk } from "../redux/features/bookings/bookingThunk";
import { hasAvailableSpots } from "../utils/availability";
import "../styles/ExperienceList.css";

const ExperienceList = ({ showAll, mine, experiences: list }) => {
  const dispatch = useDispatch();

  const { loading, error } = useSelector((s) => s.experienciasSlice);
  const { user } = useSelector((s) => s.userSlice);

  const [editingId, setEditingId] = useState(null);
  const [editPrice, setEditPrice] = useState("");
  const [bookingExperienceId, setBookingExperienceId] = useState(null);

  const handleEditClick = (exp) => {
    setEditingId(exp.id || exp._id);
    setEditPrice(exp.price);
  };

  const handleSaveEdit = async (exp) => {
    const expId = exp.id || exp._id;

    if (!editPrice || editPrice <= 0) {
      toast.warning("⚠️ El precio debe ser mayor a 0");
      return;
    }

    try {
      await dispatch(
        updateExperienciaThunk({
          id: expId,
          price: Number(editPrice),
        })
      ).unwrap();

      toast.success("✅ Precio actualizado correctamente");
      setEditingId(null);
      setEditPrice("");
    } catch (error) {
      toast.error(`❌ ${error}`);
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditPrice("");
  };

  const handleDelete = (exp) => {
    const expId = exp.id || exp._id;

    toast.warn(
      ({ closeToast }) => (
        <div style={{ padding: "10px" }}>
          <p style={{ marginBottom: "15px", fontWeight: 600 }}>
            ¿Eliminar "{exp.title}"?
          </p>
          <p style={{ marginBottom: "15px", fontSize: "13px", color: "#666" }}>
            Esta acción no se puede deshacer
          </p>
          <div
            style={{
              display: "flex",
              gap: "10px",
              justifyContent: "flex-end",
            }}
          >
            <button
              onClick={closeToast}
              className="btn-cancel-toast"
            >
              Cancelar
            </button>
            <button
              onClick={async () => {
                closeToast();
                try {
                  await dispatch(
                    deleteExperienciaThunk(expId)
                  ).unwrap();
                  toast.success(
                    "✅ Experiencia eliminada correctamente"
                  );
                } catch (error) {
                  toast.error(`❌ ${error}`);
                }
              }}
              className="btn-delete-toast"
            >
              🗑️ Eliminar
            </button>
          </div>
        </div>
      ),
      {
        position: "top-center",
        autoClose: false,
        closeButton: false,
        draggable: false,
        closeOnClick: false,
      }
    );
  };

  const handleBook = async (exp) => {
    const expId = exp.id || exp._id;

    if (!user) {
      toast.error("❌ Debes iniciar sesión para reservar");
      return;
    }

    if (exp.hasConfirmedBooking || !hasAvailableSpots(exp)) {
      toast.error("Esta experiencia ya no está disponible");
      return;
    }

    setBookingExperienceId(expId);

    try {
      await dispatch(
        createBookingThunk({
          experienceId: expId,
          numberOfParticipants: 1,
        })
      ).unwrap();

      toast.success("🎉 ¡Reserva realizada con éxito!");

    } catch (error) {
      toast.error(`❌ ${error}`);
    } finally {
      setBookingExperienceId(null);
    }
  };

  if (loading && showAll) return <Spinner />;
  if (error) return <div className="alert-error">⚠️ {error}</div>;
  if (!list?.length) {
    return (
      <div className="empty-state">
        <p>📭 No hay experiencias para mostrar.</p>
      </div>
    );
  }

  return (
    <div className="experience-list-container">
      {showAll && (
        <>
          <h2 className="list-title">
            {mine ? "📋 Mis Experiencias" : "🌟 Descubre Experiencias Únicas"}
          </h2>
          <p className="list-subtitle">
            {mine
              ? "Gestiona tus experiencias publicadas"
              : "Encuentra tu próxima aventura en Uruguay"}
          </p>
        </>
      )}

      <div className="experience-grid">
        {list.map((exp) => {
          const expId = exp.id || exp._id;
          const hasImages = Array.isArray(exp.images) && exp.images.length > 0;
          const isEditing = editingId === expId;
          const isBooking = bookingExperienceId === expId;
          const available = hasAvailableSpots(exp);
          const canBook = available && !exp.hasConfirmedBooking;
          const unavailableLabel = exp.isExpired
            ? "Vencida"
            : exp.availableSpots == null ? "Disponibilidad sin confirmar" : "Sin cupos";
          const bookingLabel = exp.hasConfirmedBooking ? "Ya reservaste" : "🎫 Reservar Ahora";

          return (
            <div key={expId} className="experience-card">
              <div className="exp-image">
                {hasImages ? (
                  <>
                    <img
                      src={exp.images[0]}
                      alt={exp.title}
                      onError={(e) => {
                        e.target.src =
                          "https://via.placeholder.com/400x250/667eea/ffffff?text=Sin+Imagen";
                      }}
                    />
                    {exp.images.length > 1 && (
                      <span className="img-count">
                        📷 {exp.images.length}
                      </span>
                    )}
                  </>
                ) : (
                  <div className="exp-no-image">
                    <span>🖼️</span>
                    <p>Sin imagen</p>
                  </div>
                )}

                {!available && (
                  <div className="sold-out-badge">❌ {unavailableLabel.toUpperCase()}</div>
                )}
              </div>

              <div className="exp-content">
                {exp.category && (
                  <span className="category-badge">
                    {exp.category.icon} {exp.category.name}
                  </span>
                )}

                <h3 className="exp-title">{exp.title}</h3>

                <p className="exp-description">
                  {exp.description?.length > 100
                    ? `${exp.description.substring(0, 100)}...`
                    : exp.description}
                </p>

                <div className="exp-details">
                  <div className="exp-detail">
                    <span className="icon">📍</span>
                    <span>{exp.location}</span>
                  </div>

                  <div className="exp-detail">
                    <span className="icon">💰</span>
                    {isEditing ? (
                      <input
                        type="number"
                        value={editPrice}
                        onChange={(e) =>
                          setEditPrice(e.target.value)
                        }
                        className="price-input-inline"
                        min="0"
                        step="50"
                      />
                    ) : (
                      <span>USD {exp.price}</span>
                    )}
                  </div>

                  <div className="exp-detail">
                    <span className="icon">👥</span>
                    <span
                      className={!available ? "text-danger" : ""}
                    >
                      {available
                        ? `${exp.availableSpots} ${exp.availableSpots === 1 ? "cupo disponible" : "cupos disponibles"}`
                        : unavailableLabel}
                    </span>
                  </div>

                  <div className="exp-detail">
                    <span className="icon">📅</span>
                    <span>
                      {new Date(exp.date).toLocaleDateString("es-UY", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>

                <div className="exp-actions">
                  {user?.role === "user" && showAll && (
                    <button
                      className={`btn-primary ${
                        !canBook ? "btn-disabled" : ""
                      }`}
                      onClick={() => handleBook(exp)}
                      disabled={!canBook || Boolean(bookingExperienceId)}
                    >
                      {isBooking ? "Reservando..." : available ? bookingLabel : `❌ ${unavailableLabel}`}
                    </button>
                  )}

                  {user?.role === "creator" && mine && (
                    <>
                      {isEditing ? (
                        <>
                          <button
                            className="btn-save"
                            onClick={() =>
                              handleSaveEdit(exp)
                            }
                          >
                            ✅ Guardar
                          </button>
                          <button
                            className="btn-cancel"
                            onClick={handleCancelEdit}
                          >
                            ❌ Cancelar
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="btn-edit"
                            onClick={() =>
                              handleEditClick(exp)
                            }
                          >
                            ✏️ Editar
                          </button>
                          <button
                            className="btn-delete"
                            onClick={() => handleDelete(exp)}
                          >
                            🗑️ Eliminar
                          </button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ExperienceList;
