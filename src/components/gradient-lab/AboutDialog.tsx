import { GradientLabLoader } from './GradientLabLoader';
import { Modal } from './Modal';

interface AboutDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AboutDialog({ open, onClose }: AboutDialogProps) {
  return (
    <Modal open={open} onClose={onClose} title="About CSS Gradient Lab">
      <div className="-mx-6 -mt-5 mb-5 h-64 overflow-hidden border-b border-border">
        <GradientLabLoader />
      </div>
      <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
        <p>
          The spinning shape is the HSL colour solid: hue runs around it, lightness from bottom to
          top, and saturation outwards from the centre. Every gradient you make is a path through a
          space like this.
        </p>
        <p>
          Blending in OKLab or OKLCH takes a path through a space built around how people perceive
          colour, so midpoints stay vivid instead of turning grey.
        </p>
        <p className="text-foreground">
          Everything runs in your browser. Saved gradients stay on this device; share links carry
          the whole gradient in the address.
        </p>
      </div>
    </Modal>
  );
}
