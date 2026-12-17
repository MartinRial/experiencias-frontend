// src/components/Register.jsx
import React, { useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { useFormik } from "formik";
import { registerSchema } from "../schemas"; // vamos a ajustar esto abajo
import { registerUserThunk } from "../redux/features/user/userThunk";
import { toast } from "react-toastify";
import "../styles/Login.css";
import { useTranslation } from "react-i18next";
import Icon from "./Icon";

const initialValues = {
  name: "",
  email: "",
  password: "",
  repeatPassword: "",
  role: "user", // default visual, podés arrancar como "user" o "creator"
};

const Register = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { user, error, loading } = useSelector((state) => state.userSlice);

  const { t } = useTranslation();

  // schema dinámico (traduce errores según idioma)
  const validationSchema = useMemo(() => registerSchema(t), [t]);

  const formik = useFormik({
    initialValues,
    validationSchema,
    onSubmit: (values) => {
      // armamos el body para backend: no mandamos repeatPassword
      const payload = {
        name: values.name,
        email: values.email,
        password: values.password,
        role: values.role,
      };

      dispatch(registerUserThunk(payload));
    },
  });

  useEffect(() => {
    if (user) {
      toast.success(t("register.success") || "Registro exitoso. Bienvenido");
      navigate(user.role === "creator" ? "/dashboard" : "/home", { replace: true });
    }
  }, [user, navigate, t]);

  // si hay error del backend -> mostrarlo
  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  return (
    <div className="auth-page auth-page-register login-container">
      <aside className="auth-brand-panel">
        <Link className="auth-brand" to="/register">
          <span className="auth-brand-icon"><Icon name="uruguayCompass" size={25} /></span>
          <span>Experiencias <strong>UY</strong></span>
        </Link>
        <div className="auth-story">
          <p className="auth-eyebrow">CADA VIAJE TIENE SU HISTORIA</p>
          <h1>Compartí lo que hace único a Uruguay.</h1>
          <p>Creá tu cuenta para reservar momentos especiales o publicar experiencias para otros viajeros.</p>
        </div>
        <p className="auth-location"><Icon name="location" size={17} /> Hecho para descubrir Uruguay</p>
      </aside>

      <main className="auth-content">
        <div className="login-card register-card">
          <p className="auth-kicker">SUMATE A LA COMUNIDAD</p>
          <h2 className="login-title">{t("register.title") || "Crear cuenta"}</h2>
          <p className="auth-description">Completá tus datos para comenzar.</p>

          <form onSubmit={formik.handleSubmit}>
          {/* Nombre */}
          <div className="form-group">
            <label htmlFor="register-name">{t("register.name_label") || "Nombre"}</label>
            <input
              id="register-name"
              type="text"
              name="name"
              placeholder={t("register.name_placeholder") || "Tu nombre"}
              value={formik.values.name}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              required
            />
            {formik.errors.name && formik.touched.name && (
              <p className="error">{formik.errors.name}</p>
            )}
          </div>

          {/* Email */}
          <div className="form-group">
            <label htmlFor="register-email">{t("register.email_label") || "Email"}</label>
            <input
              id="register-email"
              type="email"
              name="email"
              placeholder={
                t("register.email_placeholder") || "Ingresá tu email"
              }
              value={formik.values.email}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              required
              autoComplete="username"
            />
            {formik.errors.email && formik.touched.email && (
              <p className="error">{formik.errors.email}</p>
            )}
          </div>

          {/* Password */}
          <div className="form-group">
            <label htmlFor="register-password">{t("register.password_label") || "Contraseña"}</label>
            <input
              id="register-password"
              type="password"
              name="password"
              placeholder={
                t("register.password_placeholder") ||
                "Ingresá tu contraseña (mín. 6)"
              }
              value={formik.values.password}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              required
              autoComplete="new-password"
            />
            {formik.errors.password && formik.touched.password && (
              <p className="error">{formik.errors.password}</p>
            )}
          </div>

            {/* Repeat Password */}
          <div className="form-group">
            <label htmlFor="register-repeat-password">
              {t("register.repeat_password_label") ||
                "Repetir contraseña"}
            </label>
            <input
              id="register-repeat-password"
              type="password"
              name="repeatPassword"
              placeholder={
                t("register.repeat_password_placeholder") ||
                "Volvé a escribir la contraseña"
              }
              value={formik.values.repeatPassword}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              required
              autoComplete="new-password"
            />
            {formik.errors.repeatPassword && formik.touched.repeatPassword && (
              <p className="error">{formik.errors.repeatPassword}</p>
            )}
          </div>

          {/* Role */}
          <div className="form-group">
            <label htmlFor="register-role">
              {t("register.role_label") ||
                "¿Cómo querés usar la plataforma?"}
            </label>
            <select
              id="register-role"
              name="role"
              value={formik.values.role}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
            >
              <option value="user">
                {t("register.role_user") ||
                  "Quiero reservar experiencias"}
              </option>
              <option value="creator">
                {t("register.role_creator") ||
                  "Quiero publicar experiencias"}
              </option>
            </select>
            {formik.errors.role && formik.touched.role && (
              <p className="error">{formik.errors.role}</p>
            )}
          </div>

          {/* Error devuelto por backend */}
          {error && <p className="error" role="alert">{error}</p>}

          <button
            type="submit"
            className="btn-login"
            disabled={
              loading ||
              !formik.isValid || // hay errores de validación
              !formik.dirty      // nunca tocó el form
            }
          >
            {loading
              ? t("register.loading") || "Registrando..."
              : t("register.submit") || "Registrarme"}
          </button>

          <p className="register-link">
            {t("register.have_account") || "¿Ya tenés cuenta?"}{" "}
            <Link to="/">
              {t("register.login_here") || "Iniciá sesión"}
            </Link>
          </p>
          </form>
        </div>
      </main>
    </div>
  );
};

export default Register;
