import {
  getListAdminFeedbackQueryKey,
  listAdminFeedback,
  type ListAdminFeedbackStatus,
} from "@pilates/api-contracts";
import {
  ApiReadError,
  colors,
  DetailPanel,
  EmptyState,
  FootScrollView,
  Glyph,
  illustrations,
  ListDetail,
  LoadingState,
  OutlinedButton,
  QueryFailure,
  radii,
  Screen,
  ScreenTopBar,
  SegmentedTabs,
  spacing,
  surfaces,
  Text,
  useListDetail,
  usePullToRefresh,
  useRefetchOnFocus,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { bodyScroll } from "../ui/card-pieces";
import { filterCount, filterSummary, statusTabs, type CommentFilters } from "./comment-words";
import { CommentsFilterSheet } from "./comments-filter-sheet";
import { CommentsList, FilterButton } from "./comments-list";
import { CommentScreen } from "./comment-screen";
import { useIsTablet } from "../ui/use-is-tablet";
import { usePreviousScreenLabel } from "../ui/previous-screen-label";
import { ReviewColumn } from "../ui/review-column";

// One more page each time «Ver más comentarios» is tapped.
const pageStep = 50;

/**
 * Walkthrough n.º 11 (E-F18, E-F25, E-F26): the Administrator's comments in
 * the Staff app, by status (Nuevos, Revisados, Resueltos), with «Filtrar»
 * by type and app and one removable chip for the filters.
 */
export function CommentsScreen() {
  const navigation = useNavigation<{
    goBack: () => void;
    navigate: (screen: "Comment", params: { feedbackId: string }) => void;
  }>();
  const backLabel = usePreviousScreenLabel();
  const fetcher = useStaffFetcher();
  const [status, setStatus] = useState<ListAdminFeedbackStatus>("new");
  const [filters, setFilters] = useState<CommentFilters>({});
  const [filtering, setFiltering] = useState(false);
  const params = { pageSize: pageStep, status, ...filters };
  // A new tab or filter keeps the list on screen while it loads (review).
  // Page by page: the server answers 100 at most in one (audit 2-182).
  const comments = useInfiniteQuery({
    queryKey: getListAdminFeedbackQueryKey(params),
    queryFn: async ({ pageParam, signal }) => {
      const response = await listAdminFeedback({ ...params, page: pageParam }, { signal }, fetcher);
      if (response.status !== 200) throw new Error("comments_failed");
      return response.data;
    },
    getNextPageParam: (last, pages) =>
      pages.length * pageStep < last.totalItems ? pages.length + 1 : undefined,
    initialPageParam: 1,
    placeholderData: keepPreviousData,
  });
  const queryKeys = [getListAdminFeedbackQueryKey(params)];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  // Audit E1 (decision 7, F18T): on a tablet the chosen comment stands beside the list.
  const tablet = useIsTablet();
  const pages = comments.data?.pages ?? [];
  // A comment sent meanwhile pushes one onto the next page: each shows once.
  const listed = [
    ...new Map(pages.flatMap((page) => page.items).map((item) => [item.id, item])).values(),
  ];
  const panel = useListDetail(
    listed.map((comment) => comment.id),
    JSON.stringify([status, filters]),
  );
  const split = tablet && panel.chosenId !== null;
  const header = (
    <ScreenTopBar
      tabletWidth={560}
      backLabel={backLabel}
      fullBleed
      onBack={() => navigation.goBack()}
      title="Comentarios"
    />
  );

  if (comments.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando comentarios" />
      </Screen>
    );
  }
  const page = pages[pages.length - 1];
  // A refresh the server answered badly is said; with no connection the read ones stay.
  const refreshFailed = comments.error instanceof ApiReadError && !comments.isFetchNextPageError;
  if (page === undefined || refreshFailed) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure
          label="No pudimos cargar los comentarios."
          onRetry={() => void comments.refetch()}
        />
      </Screen>
    );
  }

  const counts = { new: page.newCount, resolved: page.resolvedCount, reviewed: page.reviewedCount };
  const summary = filterSummary(filters);
  const filtered = filterCount(filters);
  const now = new Date();

  const list = (
    <FootScrollView
      contentContainerStyle={bodyScroll.content}
      refreshControl={refreshControl}
      style={bodyScroll.scroll}
    >
      <SegmentedTabs
        fit
        onSelect={(next) => {
          setStatus(next);
        }}
        options={statusTabs.map((tab) => {
          const label = tab.key === status ? `${tab.label} · ${counts[tab.key]}` : tab.label;
          // STB-031: each tab as wide as its words ask, plus its own sides.
          return { key: tab.key, label, weight: label.length + 3 };
        })}
        selected={status}
      />
      <View style={styles.summary}>
        {/* E-F18 (owner, F25): the tab already says the count. */}
        <View style={styles.summaryHead}>
          <FilterButton count={filtered} onPress={() => setFiltering(true)} />
        </View>
        {summary === null ? null : (
          <View style={styles.chip}>
            <Text variant="compacto">{summary}</Text>
            <Pressable
              accessibilityLabel="Quitar filtro"
              accessibilityRole="button"
              hitSlop={spacing.sm}
              onPress={() => setFilters({})}
              style={styles.chipClose}
            >
              <Glyph color={colors.text} name="cross" size={12} strokeWidth={1.8} />
            </Pressable>
          </View>
        )}
      </View>
      {listed.length === 0 ? (
        <EmptyState
          icon="message"
          illustration={illustrations.empty}
          title="No hay comentarios aquí."
          variant="plain"
        />
      ) : (
        <CommentsList
          comments={listed}
          now={now}
          onOpen={(comment) =>
            split
              ? panel.choose(comment.id)
              : navigation.navigate("Comment", { feedbackId: comment.id })
          }
          selectedId={split ? panel.chosenId : null}
        />
      )}
      {comments.isFetchNextPageError ? (
        <QueryFailure
          label="No pudimos cargar los comentarios."
          onRetry={() => void comments.fetchNextPage()}
          variant="card"
        />
      ) : comments.hasNextPage ? (
        <OutlinedButton
          busy={comments.isFetchingNextPage}
          label="Ver más comentarios"
          onPress={() => void comments.fetchNextPage()}
        />
      ) : null}
    </FootScrollView>
  );
  const sheet = (
    <CommentsFilterSheet
      filters={filters}
      onApply={(next) => {
        setFilters(next);
        setFiltering(false);
      }}
      onClose={() => setFiltering(false)}
      status={status}
      visible={filtering}
    />
  );

  if (split && panel.chosenId !== null) {
    return (
      <Screen style={styles.screen}>
        <ListDetail
          detail={
            <DetailPanel onClose={panel.close}>
              <CommentScreen
                key={panel.chosenId}
                route={{ params: { feedbackId: panel.chosenId } }}
              />
            </DetailPanel>
          }
          list={
            <>
              {header}
              {list}
            </>
          }
        />
        {sheet}
      </Screen>
    );
  }
  return (
    <Screen style={styles.screen}>
      {header}
      <ReviewColumn>{list}</ReviewColumn>
      {sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chip: {
    ...surfaces.soft,
    backgroundColor: colors.background,
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: radii.pill,
    flexDirection: "row",
    gap: spacing.xs,
    minHeight: 32,
    paddingLeft: spacing.md,
    paddingRight: 6,
  },
  chipClose: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.borderSoft,
    borderWidth: 1,
    borderRadius: 12,
    height: 24,
    justifyContent: "center",
    width: 24,
  },
  screen: { paddingHorizontal: spacing.lg },
  summary: { ...surfaces.card, gap: spacing.smd, paddingVertical: spacing.sm },
  summaryHead: { alignItems: "center", flexDirection: "row", justifyContent: "flex-end" },
});
