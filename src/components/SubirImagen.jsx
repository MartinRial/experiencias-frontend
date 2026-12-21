import React, { useId, useState } from "react";
import { toast } from "react-toastify";
import { uploadImage } from "../services/imageService.mjs";
import Icon from "./Icon";
import "../styles/AddExperience.css";

const SubirImagen = ({ onUpload, onPendingChange, busy, setBusy, full }) => {
  const [preview, setPreview] = useState(null);
  const botonId = useId();

  const handleFileChange = event => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setPreview(null);
    onPendingChange(false);
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) ||
        file.size > 8 * 1024 * 1024) {
      toast.warning("Selecciona una imagen JPEG, PNG, WebP o GIF de hasta 8 MiB");
      return;
    }
    setBusy(true);
    onPendingChange(true);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setPreview(null);
        onPendingChange(false);
        toast.error("No se pudo leer la imagen");
        return;
      }
      setPreview(reader.result);
    };
    reader.onerror = () => {
      setPreview(null);
      onPendingChange(false);
      toast.error("No se pudo leer la imagen");
    };
    reader.onloadend = () => setBusy(false);
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!preview || busy || full) return;
    setBusy(true);
    try {
      const image = await uploadImage(preview);
      onUpload(image);
      setPreview(null);
      onPendingChange(false);
      toast.success("Imagen subida con éxito");
    } catch (error) {
      toast.error(error.response?.data?.message || "No se pudo subir la imagen");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="image-uploader" aria-busy={busy}>
      <input
        type="file"
        id={botonId}
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="image-file-input"
        onChange={handleFileChange}
        disabled={busy || full}
        aria-label="Seleccionar imagen"
      />
      <label
        htmlFor={botonId}
        className={`btn-upload-select${busy || full ? " is-disabled" : ""}`}
        aria-disabled={busy || full}
      >
        <Icon name="camera" size={16} />
        {full ? "Límite de fotos alcanzado" : "Seleccionar imagen"}
      </label>
      {preview && (
        <>
          <div className="upload-preview">
            <img src={preview} alt="Preview" />
          </div>
          <p role="status">Subí esta imagen para incluirla en la experiencia.</p>
        </>
      )}
      <div className="upload-actions">
        <button type="button" className="btn-upload" onClick={handleUpload} disabled={busy || full || !preview}>
          {busy && <span className="upload-spinner" aria-hidden="true" />}
          {full ? "Máximo 5 imágenes" : "Subir Imagen"}
        </button>
      </div>
    </div>
  );
};

export default SubirImagen;
