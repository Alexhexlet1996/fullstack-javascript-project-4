import axios from "axios";
import fsp from "node:fs/promises";
import path from "path";
import * as cheerio from "cheerio";
import debug from "debug";
import prettier from "prettier";
import Listr from "listr";

const log = debug("page-loader");

function dispatcher(item) {
  return obj[item];
}

let obj = {
  dispatcher,
  img: "src",
  link: "href",
  script: "src",
};

export default (url, dir = process.cwd(), loadingProcess = () => {}) => {
  const regexpMain = /[^a-zA-Z0-9]+/g;
  const result = url
    .replace(/http:\/\/|https:\/\//, "")
    .replace(regexpMain, "-");
  const fullPath = path.resolve(dir, result + ".html");

  log("generating the name for the main page %s", fullPath);

  let content = "";
  const dirName = result + "_files/";
  let $;

  return fsp
    .stat(dir)
    .then((stats) => {
      if (!stats.isDirectory()) {
        throw Object.assign(new Error("Failed to create directory"), {
          code: "ENOTDIR",
          path: dir,
        });
      }
      return stats;
    })
    .then(() => fsp.mkdir(path.resolve(dir, dirName), { recursive: true }))
    .catch((error) => {
      log("Write error %s: code %s, %O", dirName, error.code, error);
      throw Object.assign(new Error("Failed to create directory"), {
        code: error.code,
        path: path.resolve(dir, dirName),
      });
    })
    .then(() => {
      return axios.get(url).catch((error) => {
        log(
          "Request error %s: code %s, %O",
          url,
          error.response?.status ?? error.code,
          error,
        );
        throw Object.assign(new Error("Error requesting resource"), {
          code: error.code,
          status: error.response?.status,
          path: url,
        });
      });
    })
    .then((response) => {
      content = response.data;
      $ = cheerio.load(content);
      const resourceFilter = [];
      const images = $("img, script, link")
        .map((i, el) => {
          const tagName = el.tagName.toLowerCase();
          if (!$(el).attr(obj.dispatcher(tagName))) {
            return null;
          }
          const string = $(el).attr(obj.dispatcher(tagName));

          const fullURL = new URL(string, url).href;

          if (new URL(string, url).origin !== new URL(url).origin) {
            return null;
          }
          const noProtocol = fullURL.replace(/http:\/\/|https:\/\//, "");

          const ext = path.extname(noProtocol);
          let baseName; // это у нас расширение
          if (ext === "") {
            baseName = noProtocol.replace(regexpMain, "-") + ".html";
          } else {
            baseName =
              noProtocol.slice(0, -ext.length).replace(regexpMain, "-") + ext;
          }

          let imgName = `${dirName}${baseName}`;

          let fileName = path.resolve(dir, imgName);
          $(el).attr(obj.dispatcher(tagName), imgName);

          if (!resourceFilter.includes(fullURL)) {
            resourceFilter.push(fullURL);
          } else {
            return null;
          }

          log("constructing a path for writing resources %s", fileName);

          return {
            title: fullURL,
            task: () => {
              loadingProcess(`${fullURL}`);
              return axios
                .get(fullURL, { responseType: "arraybuffer" })
                .catch((error) => {
                  log(
                    "Request error %s: code %s, %O",
                    fullURL,
                    error.response?.status ?? error.code,
                    error,
                  );
                  throw Object.assign(new Error("Error requesting resource"), {
                    code: error.code,
                    status: error.response?.status,
                    path: fullURL,
                  });
                })
                .then((response) =>
                  fsp.writeFile(fileName, response.data).catch((error) => {
                    log(
                      "Write error %s: code %s, %O",
                      fileName,
                      error.code,
                      error,
                    );
                    throw Object.assign(new Error("File write error"), {
                      code: error.code,
                      path: fileName,
                    });
                  }),
                )
                .then(() => loadingProcess(`✔ ${fullURL}`));
            },
          };
        })
        .get();
      const tasks = images.filter((item) => item !== null);
      const isTTY = process.stdout.isTTY;
      return new Listr(tasks, {
        concurrent: 2,
        renderer: isTTY ? "default" : "verbose",
      }).run();
    })
    .then(() => prettier.format($.html(), { parser: "html", printWidth: 200 }))
    .then((formatted) => formatted.replace(/ \/>/g, ">").replace(/\n$/, ""))
    .then((formatted) => fsp.writeFile(fullPath, formatted, "utf-8"))
    .then(() => fullPath);
};
