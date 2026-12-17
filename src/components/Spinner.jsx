import React from "react";

const Spinner = () => {
  return (
    <div className="app-loading" role="status" aria-live="polite" aria-busy="true">
      <span className="loading-spinner" aria-hidden="true" />
      <span>Cargando...</span>
    </div>
  );
};

export default Spinner;
