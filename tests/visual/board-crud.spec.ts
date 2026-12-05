import { expect, test } from "@playwright/test";
import { chooseSelectOption, openHarness, openView, tableRow } from "./helpers";

test.describe("board inventory flow", () => {
  test("sorts boards by the selected field", async ({ page }) => {
    await openHarness(page);
    await openView(page, "Boards");

    await page.getByRole("button", { name: "Sort by board name" }).click();

    await expect(page.locator(".boards-table tbody .board-row").first()).toContainText(
      "Compact C3 Recovery Board"
    );
  });

  test("opens description links through the external-link API", async ({ page }) => {
    const documentationUrl = "https://example.com/esp32-datasheet";

    await openHarness(page);
    await openView(page, "Boards");
    await tableRow(page, "Workbench ESP32 DevKit").dblclick();

    const editDialog = page.getByRole("dialog").filter({ hasText: "Edit board" });
    await editDialog
      .getByLabel("Description")
      .fill(`Documentation: ${documentationUrl}`);
    await editDialog.getByRole("button", { name: "Save board" }).click();

    const link = page.getByRole("link", { name: documentationUrl });
    await expect(link).toHaveAttribute("href", documentationUrl);
    await Promise.all([
      page.waitForEvent(
        "console",
        (message) =>
          message.type() === "info" && message.text().includes(documentationUrl)
      ),
      link.click()
    ]);
  });

  test("creates, edits, persists, and deletes a board", async ({ page }) => {
    const boardName = "QA Harness C6 Board";
    const updatedBoardName = "QA Harness C6 Board Updated";

    await openHarness(page);
    await openView(page, "Boards");

    await page
      .locator(".page-header")
      .getByRole("button", { name: "Add board" })
      .click();

    const addDialog = page.getByRole("dialog").filter({ hasText: "Add board" });
    await expect(addDialog).toBeVisible();
    await addDialog.getByLabel("Board name").fill(boardName);
    await chooseSelectOption(page, "Status", "Needs flashing", addDialog);
    await addDialog.getByLabel("Chip model").fill("ESP32-C6");
    await addDialog.getByLabel("MAC address").fill("AA:BB:CC:DD:EE:01");
    await addDialog.getByLabel("Flash size bytes").fill("8388608");
    await addDialog.getByRole("combobox", { name: "Location" }).fill("QA bench");
    await addDialog.getByLabel("Notes").fill("Created by Playwright visual flow.");
    await addDialog.getByRole("button", { name: "Save board" }).click();

    await expect(addDialog).toBeHidden();
    await expect(tableRow(page, boardName)).toBeVisible();

    await page.reload();
    await openView(page, "Boards");
    await expect(tableRow(page, boardName)).toBeVisible();

    await tableRow(page, boardName).dblclick();

    const editDialog = page.getByRole("dialog").filter({ hasText: "Edit board" });
    await expect(editDialog).toBeVisible();
    await editDialog.getByLabel("Board name").fill(updatedBoardName);
    await editDialog
      .getByLabel("Notes")
      .fill("Updated by Playwright visual flow.");
    await editDialog.getByRole("button", { name: "Save board" }).click();

    await expect(editDialog).toBeHidden();
    await expect(tableRow(page, updatedBoardName)).toContainText("Needs flashing");

    await tableRow(page, updatedBoardName).click();
    await page.getByLabel("Delete board").click();

    const deleteDialog = page.getByRole("dialog").filter({ hasText: "Delete board?" });
    await expect(deleteDialog).toBeVisible();
    await deleteDialog.getByRole("button", { name: "Delete" }).click();

    await expect(deleteDialog).toBeHidden();
    await expect(tableRow(page, updatedBoardName)).toBeHidden();
  });

  test("duplicates shared board details into a separate record", async ({ page }) => {
    const sourceName = "Sensor Node S3";
    const proposedName = `${sourceName} (copy)`;
    const copyName = "Spare Sensor Node";
    const sourceNotes = "Installed under the workbench.";

    await openHarness(page);
    await openView(page, "Boards");
    await tableRow(page, sourceName).dblclick();

    const editDialog = page.getByRole("dialog").filter({ hasText: "Edit board" });
    const sourceId = await editDialog.getByLabel("Board ID").inputValue();
    await chooseSelectOption(page, "Status", "In use", editDialog);
    await editDialog.getByLabel("Notes").fill(sourceNotes);
    await editDialog.getByRole("button", { name: "Save board" }).click();
    await expect(editDialog).toBeHidden();

    const boardRows = page.locator(".boards-table tbody .board-row");
    const boardCount = await boardRows.count();
    const duplicateButton = page.getByRole("button", { name: "Duplicate board" });
    const duplicateDialog = page.getByRole("dialog").filter({ hasText: "Duplicate board" });
    await duplicateButton.click();
    await expect(duplicateDialog.getByLabel("Board name")).toHaveValue(proposedName);
    await expect(duplicateDialog.getByLabel("Description")).toHaveValue(
      "Prototype node with display and PSRAM enabled firmware."
    );
    await expect(duplicateDialog.getByLabel("Chip model")).toHaveValue("ESP32-S3");
    await expect(duplicateDialog.getByLabel("Flash size bytes")).toHaveValue("8388608");
    await expect(duplicateDialog.getByLabel("PSRAM size bytes")).toHaveValue("8388608");
    await expect(duplicateDialog.getByLabel("MAC address")).toHaveValue("");
    await expect(duplicateDialog.getByLabel("Notes")).toHaveValue("");
    await expect(duplicateDialog.getByRole("combobox", { name: "Location" })).toHaveValue("");
    await expect(duplicateDialog.getByText("Available", { exact: true })).toBeVisible();
    await expect(duplicateDialog.getByText("No project", { exact: true })).toBeVisible();
    await duplicateDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(duplicateDialog).toBeHidden();
    await expect(boardRows).toHaveCount(boardCount);

    await chooseSelectOption(page, "Status", "In use");
    await expect(page.getByLabel("Active board filters")).toContainText("Status:In use");
    await duplicateButton.click();
    await duplicateDialog.getByLabel("Board name").fill(copyName);
    await duplicateDialog.getByRole("button", { name: "Save board" }).click();
    await expect(duplicateDialog).toBeHidden();
    await expect(page.getByLabel("Active board filters")).toBeHidden();
    await expect(page.locator(".board-detail-heading")).toContainText(copyName);
    await expect(page.locator(".board-detail-timestamps")).not.toContainText("Scan updated");

    await page.reload();
    await openView(page, "Boards");
    await expect(tableRow(page, copyName)).toContainText("Available");
    await tableRow(page, copyName).dblclick();
    await expect(editDialog.getByLabel("Board ID")).not.toHaveValue(sourceId);
    await expect(editDialog.getByLabel("PSRAM size bytes")).toHaveValue("8388608");
    await expect(editDialog.getByLabel("MAC address")).toHaveValue("");
    await editDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(editDialog).toBeHidden();

    await expect(tableRow(page, sourceName)).toContainText("In use");
    await tableRow(page, sourceName).dblclick();
    await expect(editDialog.getByLabel("Board ID")).toHaveValue(sourceId);
    await expect(editDialog.getByLabel("MAC address")).toHaveValue("30:AE:A4:BB:20:02");
    await expect(editDialog.getByLabel("Notes")).toHaveValue(sourceNotes);
    await expect(editDialog.getByText("Garage Monitor", { exact: true })).toBeVisible();
  });
});
