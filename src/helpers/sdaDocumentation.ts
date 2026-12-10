export function sdaDocumentation(packageName: string, pathToProject = "") {
  const directory = `${pathToProject}docs/${packageName.slice("@nshiab/".length)}/docs/classes/`;

  return {
    directory,
    method(name: string, owner: "SimpleTable" | "SimpleDB" = "SimpleTable") {
      return `[${name}()](${directory}${owner}/${name}.md)`;
    },
  };
}
