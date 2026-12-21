// src/components/Bookings.jsx
import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { cancelBookingThunk, getMyBookingsThunk } from "../redux/features/bookings/bookingThunk";
import Spinner from "./Spinner";
import Icon from "./Icon";
import PhotoCredits from "./PhotoCredits";
import "../styles/Bookings.css";

const Bookings = () => {
  const dispatch = useDispatch();
  const { list, loading, error } = useSelector((state) => state.bookingsSlice);
  const [cancelling, setCancelling] = useState(null);

  useEffect(() => {
    dispatch(getMyBookingsThunk());
  }, [dispatch]);

  const handleCancel = async booking => {
    if (!window.confirm("¿Cancelar esta reserva?")) return;
    setCancelling(booking._id);
    try {
      await dispatch(cancelBookingThunk(booking)).unwrap();
      toast.success("Reserva cancelada");
    } catch (message) {
      toast.error(message);
    } finally {
      setCancelling(null);
    }
  };

  if (loading) return <Spinner />;
  if (error) {
    return (
      <main className="bookings-page">
        <div className="bookings-error" role="alert">
          <h1>Mis reservas</h1>
          <p>{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="bookings-page">
      <header className="bookings-header">
        <div className="bookings-heading-icon"><Icon name="calendar" size={23} /></div>
        <div>
          <p className="bookings-eyebrow">TU VIAJE, A TU RITMO</p>
          <h1>Mis reservas</h1>
          <p className="bookings-subtitle">Consultá los detalles de tus próximas experiencias.</p>
        </div>
      </header>

      {list.length === 0 ? (
        <div className="bookings-empty">
          <span className="bookings-empty-icon"><Icon name="compass" size={28} /></span>
          <h2>Todavía no tienes reservas</h2>
          <p>Explorá el catálogo y encontrá una experiencia para tu próximo viaje.</p>
          <Link className="bookings-explore-link" to="/home">Explorar experiencias</Link>
        </div>
      ) : (
        <ul className="bookings-list">
          {list.map((reserva) => (
            <li key={reserva._id} className="booking-card">
              <div className="booking-image">
                {reserva.experience?.images?.[0] ? (
                  <img src={reserva.experience.images[0]} alt="" />
                ) : (
                  <Icon name="compass" size={28} />
                )}
              </div>
              <div className="booking-content">
                <div className="booking-header">
                  <div>
                    <span className="booking-label">Experiencia reservada</span>
                    <h2 className="booking-title">{reserva.experience?.title || "Experiencia sin título"}</h2>
                  </div>
                  <span className="booking-status">Reserva</span>
                </div>
                <div className="booking-details">
                  <p className="booking-detail"><Icon name="location" size={16} /><span>{reserva.experience?.location}</span></p>
                  <p className="booking-detail"><Icon name="calendar" size={16} /><span>{new Date(reserva.experience?.date).toLocaleString("es-UY")}</span></p>
                  <p className="booking-detail"><Icon name="users" size={16} /><span>{reserva.numberOfParticipants} {reserva.numberOfParticipants === 1 ? "participante" : "participantes"}</span></p>
                </div>
                <div className="booking-footer">
                  <div className="booking-total">
                    <span>Total de la reserva</span>
                    <strong>USD {Number(reserva.totalPrice).toLocaleString("es-UY", { maximumFractionDigits: 2 })}</strong>
                  </div>
                  {Date.parse(reserva.experience?.date) > Date.now() && (
                    <button
                      type="button"
                      className="btn-cancel"
                      disabled={Boolean(cancelling)}
                      onClick={() => handleCancel(reserva)}
                    >
                      {cancelling === reserva._id ? "Cancelando..." : "Cancelar reserva"}
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {list.some(item => item.experience?.images?.length) && <PhotoCredits />}
    </main>
  );
};

export default Bookings;
