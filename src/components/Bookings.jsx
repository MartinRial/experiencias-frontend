// src/components/Bookings.jsx
import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useDispatch, useSelector } from "react-redux";
import { cancelBookingThunk, getMyBookingsThunk } from "../redux/features/bookings/bookingThunk";
import Spinner from "./Spinner";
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
  if (error) return <p className="error">❌ {error}</p>;

  return (
    <div className="bookings-container">
      <h2>📅 Mis Reservas</h2>

      {list.length === 0 ? (
        <p>No tienes reservas realizadas aún.</p>
      ) : (
        <ul className="bookings-list">
          {list.map((reserva) => (
            <li key={reserva._id} className="booking-card">
              <h3>{reserva.experience?.title || "Experiencia sin título"}</h3>
              <p>👥 Participantes: {reserva.numberOfParticipants}</p>
              <p>💰 Total: ${reserva.totalPrice}</p>
              <p>📍 Lugar: {reserva.experience?.location}</p>
              <p>
                📆 Fecha:{" "}
                {new Date(reserva.experience?.date).toLocaleString("es-UY")}
              </p>
              {Date.parse(reserva.experience?.date) > Date.now() && (
                <button type="button" className="btn-cancel" disabled={Boolean(cancelling)}
                  onClick={() => handleCancel(reserva)}>
                  {cancelling === reserva._id ? "Cancelando..." : "Cancelar reserva"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Bookings;
