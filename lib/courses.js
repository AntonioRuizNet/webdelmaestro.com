const PRIMARY_COURSES = [1, 2, 3, 4, 5, 6];

export function normalizeCourses(value) {
  return Array.isArray(value) ? PRIMARY_COURSES.filter((course) => value.includes(course)) : [];
}

export function availableCourses(articles) {
  const assigned = new Set(articles.flatMap((article) => article.courses ?? []));
  return PRIMARY_COURSES.filter((course) => assigned.has(course));
}

export function selectedCourse(value, courses) {
  return courses.find((course) => String(course) === value) ?? null;
}

export function browseUrl(path, { q, filters = [], course = null, page = 1 } = {}) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  for (const filter of filters) params.append("filter", filter);
  if (course !== null) params.set("curso", String(course));
  if (page > 1) params.set("page", String(page));
  return params.size ? `${path}?${params}` : path;
}

export function withoutCourse(path, resolvedUrl) {
  const params = new URL(resolvedUrl, "http://localhost").searchParams;
  params.delete("curso");
  params.delete("page");
  return params.size ? `${path}?${params}` : path;
}
