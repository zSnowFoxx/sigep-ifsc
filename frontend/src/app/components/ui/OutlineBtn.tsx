import { Button } from "./Button";

interface OutlineBtnProps {
  children: React.ReactNode;
  onClick?: () => void;
}

export function OutlineBtn({ children, onClick }: OutlineBtnProps) {
  return (
    <Button variant="secondary" size="lg" fullWidth onClick={onClick}>
      {children}
    </Button>
  );
}