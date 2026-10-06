import { Btn } from "../ui/Btn";
import { DialogFrame } from "../dialogs/DialogFrame";

interface WelcomeDialogProps {
  playerName: string;
  onClose: () => void;
}

const TITLE_ID = "jt-welcome-title-label";

/** Bienvenida única, mostrada solo la primera vez que una cuenta se registra. */
export function WelcomeDialog({ playerName, onClose }: WelcomeDialogProps) {
  return (
    <DialogFrame
      onClose={onClose}
      titleId={TITLE_ID}
      maxWidth={380}
      closeOnOverlayClick={false}
      textAlign="center"
      cardClassName="jt-card-glow [--jt-glow-color:var(--jt-accent-glow)]"
    >
      <div className="relative mx-auto mb-3.5 flex size-[52px] items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#8f7ef0,#5f4bd6)] text-[26px] shadow-[0_10px_24px_-10px_rgba(95,75,214,0.6)]">
        🎉
      </div>
      <p id={TITLE_ID} className="relative mb-2 text-[17px] font-extrabold text-white">
        ¡Bienvenido/a, {playerName}!
      </p>
      <p className="relative mb-3.5 text-[14px] leading-normal text-jt-muted-text">
        Tu cuenta ya está lista. Creá una sala o un grupo, invitá a tus amigos y arrancá a jugar cuando quieras.
      </p>
      <p className="relative mb-5 rounded-[10px] border border-[rgba(226,196,74,0.25)] bg-[rgba(226,196,74,0.1)] px-3 py-2.5 text-left text-[13px] leading-normal text-[#e2c44a]">
        🚧 Juntada todavía está en desarrollo: puede que te encuentres con algún error o desconexión de vez en cuando. ¡Gracias por tu
        paciencia y por darle una oportunidad!
      </p>
      <Btn onClick={onClose}>¡A jugar!</Btn>
    </DialogFrame>
  );
}
