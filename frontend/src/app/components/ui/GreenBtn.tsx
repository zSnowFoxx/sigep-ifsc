import { Button } from "./Button";

interface GreenBtnProps {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  type?: "button" | "submit";
}

export function GreenBtn({ children, onClick, disabled, loading, type = "button" }: GreenBtnProps) {
  return (
    <Button
      type={type}
      variant="primary"
      size="lg"
      fullWidth
      loading={loading}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}