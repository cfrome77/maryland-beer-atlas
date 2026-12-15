import type {StructureBuilder, StructureResolver} from 'sanity/structure'

const reportOrdering = [{field: 'submittedAt', direction: 'desc' as const}]

const reportStatusList = (S: StructureBuilder, title: string, status?: string) => {
  const base = S.documentTypeList('breweryReport')
    .title(title)
    .defaultOrdering(reportOrdering)

  return status
    ? base.filter('_type == "breweryReport" && status == $status').params({status})
    : base
}

// https://www.sanity.io/docs/structure-builder-cheat-sheet
export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      S.listItem()
        .title('Report Moderation Queue')
        .child(
          S.list()
            .title('Report Moderation Queue')
            .items([
              S.listItem()
                .title('New Reports')
                .child(reportStatusList(S, 'New Reports', 'new')),
              S.listItem()
                .title('Triaged Reports')
                .child(reportStatusList(S, 'Triaged Reports', 'triaged')),
              S.listItem()
                .title('Resolved Reports')
                .child(reportStatusList(S, 'Resolved Reports', 'resolved')),
              S.listItem()
                .title('All Reports')
                .child(reportStatusList(S, 'All Reports')),
            ])
        ),
      S.divider(),
      ...S.documentTypeListItems().filter((item) => item.getId() !== 'breweryReport'),
    ])
