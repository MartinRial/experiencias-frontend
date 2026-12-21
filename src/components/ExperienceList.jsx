import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import Spinner from "./Spinner";
import Icon from "./Icon";
import PhotoCredits from "./PhotoCredits";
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
  const [failedImages, setFailedImages] = useState([]);

  const handleEditClick = (exp) => {
    setEditingId(exp.id || exp._id);
    setEditPrice(exp.price);
  };

  const handleSaveEdit = async (exp) => {
    const expId = exp.id || exp._id;

    if (!editPrice || editPrice <= 0) {
      toast.warning("El precio debe ser mayor a 0");
      return;
    }

    try {
      await dispatch(
        updateExperienciaThunk({
          id: expId,
          price: Number(editPrice),
        })
      ).unwrap();

      toast.success("Precio actualizado correctamente");
      setEditingId(null);
      setEditPrice("");
    } catch (error) {
      toast.error(`${error}`);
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
        <div className="delete-confirmation">
          <p className="delete-confirmation-title">¿Eliminar "{exp.title}"?</p>
          <p className="delete-confirmation-description">Esta acción no se puede deshacer</p>
          <div className="delete-confirmation-actions">
            <button type="button" onClick={closeToast} className="btn-cancel-toast">
              Cancelar
            </button>
            <button
              type="button"
              onClick={async () => {
                closeToast();
                try {
                  await dispatch(deleteExperienciaThunk(expId)).unwrap();
                  toast.success("Experiencia eliminada correctamente");
                } catch (error) {
                  toast.error(`${error}`);
                }
              }}
              className="btn-delete-toast"
            >
              Eliminar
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
      toast.error("Debes iniciar sesión para reservar");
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

      toast.success("¡Reserva realizada con éxito!");
    } catch (error) {
      toast.error(`${error}`);
    } finally {
      setBookingExperienceId(null);
    }
  };

  if (loading && showAll) return <Spinner />;
  if (error && showAll) return <div className="alert-error" role="alert">{error}</div>;
  if (!list?.length) {
    return (
      <div className="empty-state">
        <p>No hay experiencias para mostrar.</p>
      </div>
    );
  }

  const sortedList = [...list].sort(
    (a, b) => Number(Boolean(b.images?.length)) - Number(Boolean(a.images?.length))
  );

  return (
    <div className="experience-list-container">
      {showAll && (
        <>
          <h2 className="list-title">
            {mine ? "Mis Experiencias" : "Experiencias para cada forma de viajar"}
          </h2>
          <p className="list-subtitle">
            {mine
              ? "Gestiona tus experiencias publicadas"
              : "Elegí tu próximo plan y descubrí el país desde otra perspectiva"}
          </p>
        </>
      )}

      <div className="experience-grid">
        {sortedList.map((exp) => {
          const expId = exp.id || exp._id;
          const hasImages = exp.images?.length > 0 && !failedImages.includes(exp.images[0]);
          const isEditing = editingId === expId;
          const isBooking = bookingExperienceId === expId;
          const available = hasAvailableSpots(exp);
          const canBook = available && !exp.hasConfirmedBooking;
          const unavailableLabel = exp.isExpired
            ? "Vencida"
            : exp.availableSpots == null ? "Disponibilidad sin confirmar" : "Sin cupos";
          const availabilityClass = exp.isExpired
            ? "status-expired"
            : exp.availableSpots == null ? "status-pending" : "status-sold-out";
          const bookingLabel = exp.hasConfirmedBooking ? "Ya reservaste" : "Reservar Ahora";

          return (
            <article key={expId} className="experience-card">
              <div className="exp-image">
                {hasImages ? (
                  <>
                    <img
                      src={exp.images[0]}
                      alt={exp.title}
                      onError={() => setFailedImages(previous => [...previous, exp.images[0]])}
                    />
                    {exp.images.length > 1 && (
                      <span className="img-count" aria-label={`${exp.images.length} fotos`}>
                        <Icon name="camera" size={14} />
                        {exp.images.length}
                      </span>
                    )}
                  </>
                ) : (
                  <div className="exp-no-image">
                    <Icon name="camera" size={28} />
                    <p>Foto próximamente</p>
                  </div>
                )}

                {!available && (
                  <div className={`sold-out-badge ${availabilityClass}`} aria-label={unavailableLabel}>
                    {unavailableLabel}
                  </div>
                )}
              </div>

              <div className="exp-content">
                {exp.category && (
                  <span className="category-badge">
                    <Icon name="tag" size={14} />
                    {exp.category.name}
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
                    <Icon name="location" size={16} />
                    <span>{exp.location}</span>
                  </div>

                  <div className="exp-detail">
                    <Icon name="tag" size={16} />
                    {isEditing ? (
                      <input
                        type="number"
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        className="price-input-inline"
                        min="0"
                        step="50"
                        aria-label="Precio de la experiencia"
                      />
                    ) : (
                      <span>USD {exp.price}</span>
                    )}
                  </div>

                  <div className="exp-detail">
                    <Icon name="users" size={16} />
                    <span className={!available ? "text-danger" : ""}>
                      {available
                        ? `${exp.availableSpots} ${exp.availableSpots === 1 ? "cupo disponible" : "cupos disponibles"}`
                        : unavailableLabel}
                    </span>
                  </div>

                  <div className="exp-detail">
                    <Icon name="calendar" size={16} />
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
                      type="button"
                      className={`btn-primary ${!canBook ? "btn-disabled" : ""}`}
                      onClick={() => handleBook(exp)}
                      disabled={!canBook || Boolean(bookingExperienceId)}
                    >
                      {isBooking ? "Reservando..." : available ? bookingLabel : unavailableLabel}
                    </button>
                  )}

                  {user?.role === "creator" && mine && (
                    <>
                      {isEditing ? (
                        <>
                          <button type="button" className="btn-save" onClick={() => handleSaveEdit(exp)}>
                            Guardar
                          </button>
                          <button type="button" className="btn-cancel" onClick={handleCancelEdit}>
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <>
                          <button type="button" className="btn-edit" onClick={() => handleEditClick(exp)}>
                            Editar
                          </button>
                          <button type="button" className="btn-delete" onClick={() => handleDelete(exp)}>
                            Eliminar
                          </button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {sortedList.some(exp => exp.images?.length) && <PhotoCredits />}
    </div>
  );
};

export default ExperienceList;
