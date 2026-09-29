// Recuperación de contraseña por email, apagada hasta implementarla en serio.
// Se prende con VITE_PASSWORD_RESET_ENABLED=true en el build del frontend, junto
// con PASSWORD_RESET_ENABLED=true en el backend (sin esa, los endpoints del
// backend responden 503 aunque acá se muestre el link).
export const PASSWORD_RESET_ENABLED = import.meta.env.VITE_PASSWORD_RESET_ENABLED === "true";
