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

  return (
    <div className="relative">
      <label className="block text-xs font-medium text-muted-foreground mb-1">
        {label}
      </label>
      <CustomSelect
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
