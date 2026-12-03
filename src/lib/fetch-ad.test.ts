import { describe, expect, it } from "vitest";
import { fetchAdText, FetchAdError, isPrivateIp } from "./fetch-ad";

describe("isPrivateIp", () => {
  it.each(["10.1.2.3", "127.0.0.1", "0.0.0.0", "169.254.169.254", "172.16.0.1", "172.31.255.255", "192.168.1.1", "100.64.0.1", "::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1"])(
    "blocks %s",
    (ip) => expect(isPrivateIp(ip)).toBe(true),
  );

  it.each(["8.8.8.8", "172.32.0.1", "100.128.0.1", "2606:4700::1111"])("allows %s", (ip) => expect(isPrivateIp(ip)).toBe(false));
});

describe("fetchAdText", () => {
  it("refuses links that aren't http or https", async () => {
    await expect(fetchAdText("file:///etc/passwd")).rejects.toBeInstanceOf(FetchAdError);
  });

  it("refuses links that resolve to this machine", async () => {
    await expect(fetchAdText("http://localhost:3000/admin")).rejects.toThrow("can't be opened");
  });
});
