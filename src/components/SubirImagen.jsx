import React, { useId, useState } from "react";
import { toast } from "react-toastify";
import { uploadImage } from "../services/imageService.mjs";

const SubirImagen = ({ onUpload, busy, setBusy, full }) => {
  const [preview, setPreview] = useState(null);
  const botonId = useId();

  const handleFileChange = event => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setPreview(null);
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) ||
        file.size > 8 * 1024 * 1024) {
      toast.warning("Selecciona una imagen JPEG, PNG, WebP o GIF de hasta 8 MiB");
      return;
    }
    setBusy(true);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result);
    reader.onerror = () => toast.error("No se pudo leer la imagen");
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
      toast.success("Imagen subida con éxito");
    } catch (error) {
      toast.error(error.response?.data?.message || "No se pudo subir la imagen");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: "2rem auto", textAlign: "center" }}>
      <h2>Subir Imagen a Cloudinary</h2>
      <input type="file" id={botonId} accept="image/jpeg,image/png,image/webp,image/gif"
        hidden onChange={handleFileChange} disabled={busy || full} />
      <label htmlFor={botonId} style={{
        backgroundColor: "#007bff", color: "#fff", padding: "10px 20px",
        borderRadius: "8px", cursor: "pointer", textAlign: "center", width: "fit-content",
      }}>
        📤 Subir archivo
      </label>
      {preview && (
        <div style={{ marginTop: 20 }}>
          <img src={preview} alt="Vista previa" style={{ width: "100%", borderRadius: 10 }} />
        </div>
      )}
      <div style={{ marginTop: 20 }}>
        <button type="button" onClick={handleUpload} disabled={busy || full || !preview}>
          {full ? "Máximo 5 imágenes" : "Subir Imagen"}
        </button>
      </div>
    </div>
  );
};

export default SubirImagen;
