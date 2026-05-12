import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function PlaceholderPage({ title }: { title: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Belum tersedia.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-64 rounded-md border border-dashed border-slate-200 bg-slate-50" />
      </CardContent>
    </Card>
  );
}
