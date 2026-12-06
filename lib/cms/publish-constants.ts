/** Live publish (PUT /api/cms-editor-space/content) must send this header - blocks accidental scripted publishes. */
export const CMS_PUBLISH_CONFIRM_HEADER = "x-cms-publish";
export const CMS_PUBLISH_CONFIRM_VALUE = "1";
