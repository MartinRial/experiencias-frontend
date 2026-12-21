// src/components/Login.jsx
import React, { useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { useFormik } from "formik";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import Icon from "./Icon";

import { getLoginSchema } from "../schemas";
import { loginUserThunk } from "../redux/features/user/userThunk";

import "../styles/Login.css";

const initialValues = {
  email: "",
  password: "",
};

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector((state) => state.userSlice);
  const { t, i18n } = useTranslation();

  const validationSchema = useMemo(
    () => getLoginSchema(t),
    [t]
  );

  const formik = useFormik({
    initialValues,
    validationSchema,
    onSubmit: async (values, { resetForm }) => {
      try {
        const result = await dispatch(loginUserThunk(values));

        if (loginUserThunk.fulfilled.match(result)) {
          toast.success("Bienvenido a tus experiencias");

          navigate(result.payload.user.role === "creator" ? "/dashboard" : "/home", { replace: true });
          resetForm();
        } else {
          toast.error(result.payload || "Error al iniciar sesión");
        }
      } catch {
        toast.error("Error inesperado al iniciar sesión");
      }
    },
  });


  return (
    <div className="auth-page login-container">
      <aside className="auth-brand-panel">
        <Link className="auth-brand" to="/login">
          <span className="auth-brand-icon"><Icon name="uruguayCompass" size={25} /></span>
          <span>Experiencias <strong>UY</strong></span>
        </Link>
        <div className="auth-story">
          <p className="auth-eyebrow">DESCUBRÍ LO AUTÉNTICO</p>
          <h1>Un país de historias por vivir.</h1>
          <p>Encontrá experiencias locales, conectá con quienes las crean y empezá a explorar Uruguay.</p>
        </div>
        <p className="auth-location"><Icon name="location" size={17} /> Hecho para descubrir Uruguay</p>
      </aside>

      <main className="auth-content">
        <div className="login-card">
          <p className="auth-kicker">TU PRÓXIMA EXPERIENCIA EMPIEZA AQUÍ</p>
          <h2 className="login-title">
            {t("login.title") || "Inicia sesión"}
          </h2>
          <p className="auth-description">Ingresá a tu cuenta para continuar explorando.</p>

          <form onSubmit={formik.handleSubmit}>
            <div className="form-group">
              <label htmlFor="login-email">{t("login.email") || "Email"}</label>
              <input
                id="login-email"
                type="email"
                name="email"
                placeholder={t("login.email_placeholder") || "Ingresá tu email"}
                value={formik.values.email}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                autoComplete="username"
                required
                aria-invalid={Boolean(formik.touched.email && formik.errors.email)}
                aria-describedby={formik.touched.email && formik.errors.email ? "login-email-error" : undefined}
              />
              {formik.touched.email && formik.errors.email && (
                <p id="login-email-error" className="error" role="alert">{formik.errors.email}</p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="login-password">{t("login.password") || "Contraseña"}</label>
              <input
                id="login-password"
                type="password"
                name="password"
                placeholder={t("login.password_placeholder") || "Ingresá tu contraseña"}
                value={formik.values.password}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                autoComplete="current-password"
                required
                aria-invalid={Boolean(formik.touched.password && formik.errors.password)}
                aria-describedby={formik.touched.password && formik.errors.password ? "login-password-error" : undefined}
              />
              {formik.touched.password && formik.errors.password && (
                <p id="login-password-error" className="error" role="alert">{formik.errors.password}</p>
              )}
            </div>

            <button type="submit" className="btn-login" disabled={loading || !formik.isValid}>
              {loading ? t("login.loading") || "Ingresando..." : t("login.submit") || "Comenzar experiencia"}
            </button>

            <p className="register-link">
              {t("login.no_account") || "¿No tenés cuenta?"}{" "}
              <Link to="/register">{t("login.register_here") || "Registrate aquí"}</Link>
            </p>

            <div className="lang-switch" aria-label="Idioma">
              <button type="button" aria-pressed={i18n.language.startsWith("es")} onClick={() => i18n.changeLanguage("es")}>
                ES
              </button>
              <button type="button" aria-pressed={i18n.language.startsWith("en")} onClick={() => i18n.changeLanguage("en")}>
                EN
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default Login;
