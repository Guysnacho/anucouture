/* The private mail bucket. Declared here too, so types hold before `yarn cf-typegen` is rerun. */
interface CloudflareEnv {
  MAIL: R2Bucket;
}
