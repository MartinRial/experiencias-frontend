// src/components/AddExperience.jsx
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { addExperienciaThunk } from "../redux/features/experiences/experienceThunk";
import Spinner from "./Spinner";
import { toast } from "react-toastify";
import { getCategoriesThunk } from "../redux/features/categories/categoryThunk";
import { deleteImage } from "../services/imageService.mjs";
import { DEPARTAMENTOS_URUGUAY } from "../utils/deptos";
import SubirImagen from "./SubirImagen";
import "../styles/AddExperience.css";

const AddExperience = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.userSlice);
  const { ownList: list, ownLoading: loading } = useSelector((s) => s.experienciasSlice);

  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    capacity: 1,
    date: "",
    department: "",
    category: "",
  });

  const [images, setImages] = useState([]);
  const [imageBusy, setImageBusy] = useState(false);
  const [imagePending, setImagePending] = useState(false);
  const { list: categories, loading: loadingCategories, error: categoriesError } =
    useSelector(s => s.categorySlice);

  const MAX_EXPERIENCIAS_PLUS = 10;
  const MAX_IMAGENES = 5;

  useEffect(() => {
    dispatch(getCategoriesThunk());
  }, [dispatch]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const removeImage = async publicId => {
    setImageBusy(true);
    try {
      await deleteImage(publicId);
      setImages(previous => previous.filter(image => image.public_id !== publicId));
    } catch (error) {
      toast.error(error.response?.data?.message || "No se pudo eliminar la imagen");
    } finally {
      setImageBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (imageBusy || loading) return;
    if (imagePending) {
      toast.warning("Subí la foto antes de publicar la experiencia");
      return;
    }

    // Validar límite de plan
    if (user?.plan === "plus" && list.length >= MAX_EXPERIENCIAS_PLUS) {
      toast.warning("Has alcanzado el límite de 10 experiencias con tu plan PLUS");
      return;
    }

    // Validar campos
    const { title, description, price, capacity, date, department, category } = form;
    if (!title.trim() || !description.trim() || !price || !capacity || !date || !department || !category) {
      toast.error("Por favor completa todos los campos obligatorios");
      return;
    }

    if (Number(price) <= 0 || !Number.isInteger(Number(capacity)) || Number(capacity) < 1 || Date.parse(date) <= Date.now()) {
      toast.warning("Revisa el precio, la capacidad y la fecha futura de la experiencia");
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      price: Number(price),
      capacity: Number(capacity),
      date: new Date(date).toISOString(),
      location: department,
      category: categories.find(item => item._id === category) ?? category,
      images: images.map(image => image.secure_url),
    };

    const result = await dispatch(addExperienciaThunk(payload));

    if (addExperienciaThunk.fulfilled.match(result)) {
      toast.success("Experiencia creada exitosamente ");
      
      // Reset
      setForm({
        title: "",
        description: "",
        price: "",
        capacity: 1,
        date: "",
        department: "",
        category: "",
      });
      setImages([]);
      setImagePending(false);
    } else {
      toast.error(result.payload || "Error al crear la experiencia");
    }
  };

  const limiteAlcanzado = user?.plan === "plus" && list.length >= MAX_EXPERIENCIAS_PLUS;

  if (loading) return <Spinner />;

  return (
    <div className="add-experience-container">
      {limiteAlcanzado && (
        <div className="alert-warning" role="status">
          Alcanzaste el límite de 10 experiencias de tu plan Plus.{" "}
          <strong>Actualiza a PREMIUM</strong> para experiencias ilimitadas.
        </div>
      )}

      <form className="form-experience" onSubmit={handleSubmit}>
        <div className="form-field form-field-full">
          <label htmlFor="experience-title">Título <span aria-hidden="true">*</span></label>
          <input
            id="experience-title"
            type="text"
            name="title"
            placeholder="Ej: Tour por Colonia del Sacramento"
            value={form.title}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-field form-field-full">
          <label htmlFor="experience-description">Descripción <span aria-hidden="true">*</span></label>
          <textarea
            id="experience-description"
            name="description"
            placeholder="Describe la experiencia..."
            value={form.description}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="experience-department">Departamento <span aria-hidden="true">*</span></label>
            <select id="experience-department" name="department" value={form.department} onChange={handleChange} required>
              <option value="">-- Selecciona un departamento --</option>
              {DEPARTAMENTOS_URUGUAY.map((dep) => (
                <option key={dep} value={dep}>{dep}</option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="experience-price">Precio (USD) <span aria-hidden="true">*</span></label>
            <input
              id="experience-price"
              type="number"
              name="price"
              min="0.01"
              step="0.01"
              value={form.price}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="experience-date">Fecha y hora <span aria-hidden="true">*</span></label>
            <input
              id="experience-date"
              type="datetime-local"
              name="date"
              value={form.date}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="experience-capacity">Capacidad <span aria-hidden="true">*</span></label>
            <input
              id="experience-capacity"
              type="number"
              name="capacity"
              min="1"
              value={form.capacity}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-field form-field-full">
          <label htmlFor="experience-category">Categoría <span aria-hidden="true">*</span></label>
          <select id="experience-category" name="category" value={form.category} onChange={handleChange} required>
            <option value="">-- Selecciona una categoría --</option>
            {loadingCategories ? (
              <option disabled>Cargando categorías...</option>
            ) : categoriesError ? (
              <option disabled>No se pudieron cargar las categorías</option>
            ) : categories.length > 0 ? (
              categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))
            ) : (
              <option disabled>No hay categorías disponibles</option>
            )}
          </select>
        </div>

        <div className="image-uploader-block" aria-busy={imageBusy}>
          <div className="upload-block-heading">
            <h3>Fotos de la experiencia</h3>
            <span>Opcional · hasta 5</span>
          </div>
          <SubirImagen onUpload={image => setImages(previous => [...previous, image])}
            onPendingChange={setImagePending} busy={imageBusy} setBusy={setImageBusy}
            full={images.length >= MAX_IMAGENES} />

          {images.length > 0 && (
            <div className="images-preview" aria-label="Imágenes agregadas">
              {images.map(({ secure_url: url, public_id: publicId }) => (
                <div key={publicId} className="img-mini">
                  <a href={url} target="_blank" rel="noreferrer" title={publicId}>
                    <img src={url} alt="Preview" />
                  </a>
                  <button
                    type="button"
                    className="btn-remove-img"
                    aria-label="Eliminar imagen"
                    disabled={imageBusy}
                    onClick={() => removeImage(publicId)}
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button type="submit" className="btn-submit" disabled={limiteAlcanzado || loading || imageBusy || imagePending || loadingCategories}>
          {limiteAlcanzado ? "Límite alcanzado" : "Publicar experiencia"}
        </button>
      </form>
    </div>
  );
};

export default AddExperience;
