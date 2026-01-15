import { Card, CardContent } from "@/components/ui/card";
import { useNavigate } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";

interface LexiconProjectCardProps {
  id: string;
  name: string;
  created_at?: string | null;
  updated_at?: string | null;
  showActions?: boolean;
}

export function LexiconProjectCard({
  id,
  name,
  created_at,
  updated_at,
}: LexiconProjectCardProps) {
  const navigate = useNavigate();

  return (
    <Card
      className="cursor-pointer hover:shadow-md transition"
      onClick={() =>
        navigate({
          to: "/lexicon-projects/$projectId",
          params: { projectId: id },
        })
      }
    >
      <CardContent className="p-4 space-y-2">
        <h3 className="text-lg font-semibold">{name}</h3>

        <div className="text-sm text-muted-foreground">
          {created_at ? (
            <div>
              Created{" "}
              {formatDistanceToNow(new Date(created_at), { addSuffix: true })}
            </div>
          ) : null}

          {updated_at ? (
            <div>
              Updated{" "}
              {formatDistanceToNow(new Date(updated_at), { addSuffix: true })}
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
