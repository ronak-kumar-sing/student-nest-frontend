"use client";

import {
  useMutation,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  addFavorite,
  removeFavorite,
  type FavoriteCard,
  type PropertyPublic,
  type SearchRoomsResponse,
} from "@/lib/api";

type FavoritesPage = {
  items: FavoriteCard[];
  hasMore: boolean;
  nextCursor: Record<string, never> | null;
};

export interface FavoriteMutationInput {
  propertyId: string;
  nextSaved: boolean;
}

interface FavoriteMutationContext {
  prevRooms: Array<[QueryKey, InfiniteData<SearchRoomsResponse> | undefined]>;
  prevProperties: Array<[QueryKey, PropertyPublic | undefined]>;
  prevFavorites: Array<[QueryKey, InfiniteData<FavoritesPage> | undefined]>;
}

export async function invalidateFavoriteQueries(
  queryClient: QueryClient,
  propertyId: string
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ["favorites"] }),
    queryClient.invalidateQueries({ queryKey: ["rooms"] }),
    queryClient.invalidateQueries({ queryKey: ["property", propertyId] }),
  ]);
}

export function useFavoriteMutation(options?: {
  onFavoriteChange?: (propertyId: string, nextSaved: boolean) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation<
    unknown,
    unknown,
    FavoriteMutationInput,
    FavoriteMutationContext
  >({
    mutationFn: async ({ propertyId, nextSaved }) => {
      if (nextSaved) {
        return await addFavorite(propertyId);
      }
      return await removeFavorite(propertyId);
    },
    onMutate: async ({ propertyId, nextSaved }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ["favorites"] }),
        queryClient.cancelQueries({ queryKey: ["rooms"] }),
        queryClient.cancelQueries({ queryKey: ["property", propertyId] }),
      ]);

      const prevRooms = queryClient.getQueriesData<
        InfiniteData<SearchRoomsResponse>
      >({ queryKey: ["rooms"] });
      const prevProperties = queryClient.getQueriesData<PropertyPublic>({
        queryKey: ["property", propertyId],
      });
      const prevFavorites = queryClient.getQueriesData<
        InfiniteData<FavoritesPage>
      >({ queryKey: ["favorites"] });

      queryClient.setQueriesData<InfiniteData<SearchRoomsResponse>>(
        { queryKey: ["rooms"] },
        (old) => {
          if (!old?.pages) return old;
          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              items: page.items.map((item) =>
                item.id === propertyId
                  ? { ...item, isFavorite: nextSaved }
                  : item
              ),
            })),
          };
        }
      );

      queryClient.setQueriesData<PropertyPublic>(
        { queryKey: ["property", propertyId] },
        (old) => (old ? { ...old, isFavorite: nextSaved } : old)
      );

      if (!nextSaved) {
        queryClient.setQueriesData<InfiniteData<FavoritesPage>>(
          { queryKey: ["favorites"] },
          (old) => {
            if (!old?.pages) return old;
            return {
              ...old,
              pages: old.pages.map((page) => ({
                ...page,
                items: page.items.filter((item) => item.id !== propertyId),
              })),
            };
          }
        );
      }

      options?.onFavoriteChange?.(propertyId, nextSaved);

      return { prevRooms, prevProperties, prevFavorites };
    },
    onError: (_err, variables, context) => {
      if (context) {
        for (const [key, data] of context.prevRooms) {
          queryClient.setQueryData(key, data);
        }
        for (const [key, data] of context.prevProperties) {
          queryClient.setQueryData(key, data);
        }
        for (const [key, data] of context.prevFavorites) {
          queryClient.setQueryData(key, data);
        }
      }
      options?.onFavoriteChange?.(variables.propertyId, !variables.nextSaved);
      toast.error("Could not update saved rooms. Please try again.");
    },
    onSettled: async (_data, _err, variables) => {
      await invalidateFavoriteQueries(queryClient, variables.propertyId);
    },
  });
}
