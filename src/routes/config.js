"use strict";

const express = require("express");
const { getPublicConfig } = require("../config/store");

const router = express.Router();

router.get("/", (req, res) => {
  res.json(getPublicConfig());
});

module.exports = router;
