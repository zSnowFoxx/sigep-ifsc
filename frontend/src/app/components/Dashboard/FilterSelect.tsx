import { useId } from "react";
import { CustomSelect } from "../ui/CustomSelect";

interface FilterSelectProps {
  label: string;
  value: string;
  options: string[];
  onChange: (val: string) => void;
}

export default function FilterSelect({
  label,
  value,
  options,
  onChange,
}: FilterSelectProps) {
  const placeholder = `Todos os ${label.split(" ")[0].toLowerCase()}s`;
  const id = useId();

  return (
    <div className="relative">
      <label htmlFor={id} className="block text-xs font-medium text-muted-foreground mb-1">
        {label}
      </label>
      <CustomSelect
        id={id}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full"
        triggerClassName="px-3 py-2 text-sm rounded-lg bg-[#f7f8fa]"
        options={options.map((option) => ({
          value: option,
          label: option || placeholder,
        }))}
      />
    </div>
  );
}
