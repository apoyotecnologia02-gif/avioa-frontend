import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
interface Props {
  id: string;
  label: string;
  value: string;
  options: readonly string[];
  placeholder?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}
export function Selector(p: Props) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={p.id}>{p.label}</Label>
      <Select value={p.value} onValueChange={p.onChange} disabled={p.disabled}>
        <SelectTrigger id={p.id}>
          <SelectValue placeholder={p.placeholder} />
        </SelectTrigger>
        <SelectContent>
          {p.options.map((value) => (
            <SelectItem key={value} value={value}>
              {value}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
