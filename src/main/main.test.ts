import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const window = {
    isMinimized: vi.fn(() => true),
    loadFile: vi.fn(),
    on: vi.fn<(event: string, listener: () => void) => void>(),
    restore: vi.fn(),
    show: vi.fn(),
    webContents: {
      session: {
        on: vi.fn(),
        setDevicePermissionHandler: vi.fn(),
        setPermissionCheckHandler: vi.fn(),
        setPermissionRequestHandler: vi.fn()
      }
    }
  };

  return {
    app: {
      getName: vi.fn(() => "ESP Board Vault"),
      getPath: vi.fn<(name: string) => string>(),
      getVersion: vi.fn(() => "1.0.0"),
      on: vi.fn<(event: string, listener: () => void) => void>(),
      quit: vi.fn(),
      requestSingleInstanceLock: vi.fn<() => boolean>(),
      setDesktopName: vi.fn(),
      setName: vi.fn(),
      setPath: vi.fn(),
      whenReady: vi.fn<() => Promise<void>>()
    },
    BrowserWindow: vi.fn(function () {
      return window;
    }),
    ipcMain: { handle: vi.fn() },
    Menu: { setApplicationMenu: vi.fn() },
    prepareUpgradeSnapshot: vi.fn(),
    readFileSync: vi.fn<(filename: string) => string>(),
    window
  };
});

vi.mock("electron", () => ({
  app: mocks.app,
  BrowserWindow: mocks.BrowserWindow,
  ipcMain: mocks.ipcMain,
  Menu: mocks.Menu
}));
vi.mock("./upgradeSnapshots", () => ({
  prepareUpgradeSnapshot: mocks.prepareUpgradeSnapshot
}));
vi.mock("node:fs", async (importOriginal) => ({
  ...(await importOriginal<typeof import("node:fs")>()),
  readFileSync: mocks.readFileSync
}));

describe("desktop startup", () => {
  const appData = path.resolve("test-app-data");
  const defaultUserData = path.join(appData, "ESP Board Vault");

  beforeEach(() => {
    vi.resetModules();
    vi.resetAllMocks();
    vi.stubEnv("VITE_DEV_SERVER_URL", undefined);
    mocks.app.getPath.mockImplementation((name) =>
      name === "appData" ? appData : defaultUserData
    );
    mocks.readFileSync.mockImplementation(() => {
      throw new Error("File not found");
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("applies the configured data path before deciding whether to start", async () => {
    const configuredUserData = path.resolve("test-custom-user-data");
    mocks.readFileSync.mockReturnValueOnce(
      JSON.stringify({ userDataPath: configuredUserData })
    );
    mocks.app.requestSingleInstanceLock.mockReturnValue(false);

    await import("./main");

    expect(mocks.app.setPath).toHaveBeenCalledWith("userData", configuredUserData);
    expect(mocks.app.setPath.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.app.requestSingleInstanceLock.mock.invocationCallOrder[0]
    );
    expect(mocks.app.quit).toHaveBeenCalledOnce();
    expect(mocks.app.whenReady).not.toHaveBeenCalled();
    expect(mocks.prepareUpgradeSnapshot).not.toHaveBeenCalled();
    expect(mocks.BrowserWindow).not.toHaveBeenCalled();
  });

  it("uses the primary window for a second launch and reopens a closed window", async () => {
    let markReady = () => {};
    const ready = new Promise<void>((resolve) => {
      markReady = resolve;
    });
    mocks.app.whenReady.mockReturnValue(ready);
    mocks.app.requestSingleInstanceLock.mockReturnValue(true);

    await import("./main");

    const secondInstance = getListener(mocks.app.on, "second-instance");
    secondInstance();
    expect(mocks.BrowserWindow).not.toHaveBeenCalled();

    markReady();
    await vi.waitFor(() => expect(mocks.window.show).toHaveBeenCalledOnce());
    expect(mocks.BrowserWindow).toHaveBeenCalledOnce();
    expect(mocks.window.restore.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.window.show.mock.invocationCallOrder[0]
    );

    getListener(mocks.window.on, "closed")();
    secondInstance();

    await vi.waitFor(() => expect(mocks.BrowserWindow).toHaveBeenCalledTimes(2));
    expect(mocks.prepareUpgradeSnapshot).toHaveBeenCalledOnce();
  });
});

function getListener(mock: typeof mocks.app.on, event: string): () => void {
  const listener = mock.mock.calls.find(([name]) => name === event)?.[1];
  if (!listener) {
    throw new Error(`No listener for ${event}`);
  }
  return listener;
}
