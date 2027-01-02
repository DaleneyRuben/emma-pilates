import { useGetAdminFeedback } from "@pilates/api-contracts";
import { DetailPanelContext } from "@pilates/mobile-core";
import { render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { CommentScreen } from "./comment-screen";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual<object>("@react-navigation/native"),
  useNavigation: () => ({ goBack: jest.fn() }),
  useRoute: () => ({ params: { feedbackId: "fb-1" } }),
}));
jest.mock("@pilates/api-contracts", () => ({
  ...jest.requireActual<object>("@pilates/api-contracts"),
  useGetAdminFeedback: jest.fn(),
}));
jest.mock("../staff-fetcher", () => ({ useStaffFetcher: () => jest.fn() }));

// E-F19d (rule R01): the failure stands alone in the middle of a tablet.
describe("a comment that could not load, on a tablet", () => {
  beforeEach(() => {
    jest.mocked(useGetAdminFeedback).mockReturnValue({
      isError: true,
      isPending: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useGetAdminFeedback>);
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 834, scale: 2, width: 1194 });
  });
  afterEach(() => jest.restoreAllMocks());

  it("starts its title where the centred column does", async () => {
    const screen = await render(<CommentScreen />);

    expect(screen.getByText("No pudimos cargar el comentario.")).toBeOnTheScreen();
    expect(screen.getByTestId("screen-top-bar-content")).toHaveStyle({
      alignSelf: "center",
      maxWidth: 560,
    });
  });

  it("starts its title at the panel's edge beside the list", async () => {
    const screen = await render(
      <DetailPanelContext.Provider value>
        <CommentScreen />
      </DetailPanelContext.Provider>,
    );

    expect(screen.getByRole("header", { name: "Comentario" })).toBeOnTheScreen();
    expect(screen.queryByTestId("screen-top-bar-content")).toBeNull();
  });
});
