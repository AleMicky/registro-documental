/** Pide permiso de notificaciones; llamar desde un clic del usuario. */
export function pedirPermisoDeAvisos() {
  if ("Notification" in window && Notification.permission === "default") {
    void Notification.requestPermission();
  }
}

/** Notificación del sistema, solo si la pestaña no está a la vista. */
export function avisarEnEscritorio(titulo: string, cuerpo: string) {
  if (
    !("Notification" in window) ||
    Notification.permission !== "granted" ||
    !document.hidden
  ) {
    return;
  }
  const aviso = new Notification(titulo, { body: cuerpo });
  aviso.onclick = () => {
    window.focus();
    aviso.close();
  };
}
