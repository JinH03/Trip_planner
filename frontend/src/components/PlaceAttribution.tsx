
import type {
  PlaceAttribution as PlaceAttributionData,
  PlaceSource,
} from "@/types/place";

interface PlaceAttributionProps {
  source: PlaceSource;

  attributions?: PlaceAttributionData[];

  showGoogleBrand?: boolean;

  className?: string;
}

function getSafeProviderUrl(
  value: string | null,
): string | null {

  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" &&
      url.protocol !== "http:"
    ) {
      return null;
    }

    if (url.username || url.password) {
      return null;
    }

    return url.href;

  } catch {
    return null;
  }
}

export default function PlaceAttribution({
  source,
  attributions = [],
  showGoogleBrand = true,
  className = "",
}: PlaceAttributionProps) {

  if (source !== "google") {
    return null;
  }

  const validAttributions = attributions
    .filter(
      (item) =>
        typeof item.provider === "string" &&
        item.provider.trim().length > 0,
    )
    .map((item) => ({
      provider: item.provider.trim(),

      providerUri: getSafeProviderUrl(
        item.provider_uri,
      ),
    }));

  const uniqueAttributions = Array.from(
    new Map(
      validAttributions.map((item) => [
        JSON.stringify([
          item.provider,
          item.providerUri,
        ]),
        item,
      ]),
    ).values(),
  );

  if (
    !showGoogleBrand &&
    uniqueAttributions.length === 0
  ) {
    return null;
  }

  return (
    <div
      aria-label="장소 데이터 출처"
      className={`space-y-1 text-xs text-slate-600 ${className}`}
    >
      {showGoogleBrand && (
        <p
          translate="no"
          className="font-medium"
        >
          Google Maps
        </p>
      )}

      {uniqueAttributions.length > 0 && (
        <div className="space-y-1">
          <p className="font-medium">
            데이터 제공자
          </p>

          <ul className="space-y-1">
            {uniqueAttributions.map((item) => (
              <li
                key={JSON.stringify([
                  item.provider,
                  item.providerUri,
                ])}
                className="break-words"
              >
                {item.providerUri ? (
                  <a
                    href={item.providerUri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-blue-700"
                  >
                    {item.provider}
                  </a>
                ) : (
                  <span>
                    {item.provider}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
