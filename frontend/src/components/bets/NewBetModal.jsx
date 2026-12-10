import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import Modal from "../ui/Modal";
import TextInput from "../form/TextInput";
import SelectInput from "../form/SelectInput";
import { createBet } from "../../store/betsSlice";
import { useToast } from "../../context/ToastContext";
import { useSettings } from "../../context/SettingsContext";
import { useForm } from "../../hooks/useForm";
import { validateBet } from "../../utils/validators";
import { CATEGORIES, DURATIONS } from "../../data/constants";

const BET_DEFAULTS = { question: "", optionA: "", optionB: "", category: "Campus Drama", hours: "24" };

export default function NewBetModal({ open, prefill, onClose }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const { play } = useSettings();

  const form = useForm({
    initialValues: BET_DEFAULTS,
    validate: validateBet,
    onSubmit: async values => {
      try {
        // POST /api/bets -> CALL sp_create_bet(...)
        await dispatch(createBet({
          question: values.question.trim(), optionA: values.optionA.trim(), optionB: values.optionB.trim(),
          category: values.category, hours: Number(values.hours)
        })).unwrap();
        toast("Bet posted");
        play(660);
        onClose();
        navigate("/bets?sort=newest");
      } catch (message) {
        toast(message, "error");          // e.g. "You already have 5 open bets..." from MySQL
      }
    }
  });

  // Every time the modal opens, start from the defaults plus any pre-filled values.
  useEffect(() => {
    if (open) form.reset({ ...BET_DEFAULTS, ...(prefill || {}) });
  }, [open, prefill]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal open={open} onClose={onClose} title="Drop a bet" hint="Make it juicy. Vague bets get ignored.">
      <form onSubmit={form.handleSubmit} noValidate>
        <TextInput form={form} name="question" label="The question" required counter maxLength={120}
                   placeholder="Will Raj actually show up on time?" />
        <div className="form-grid">
          <TextInput form={form} name="optionA" label="Option A" required maxLength={40} placeholder="Yes, miracles happen" />
          <TextInput form={form} name="optionB" label="Option B" required maxLength={40} placeholder="No, lost cause" />
          <SelectInput form={form} name="category" label="Category" options={CATEGORIES.slice(1)} />
          <SelectInput form={form} name="hours" label="Closes in" options={DURATIONS} />
        </div>
        <div className="modal-buttons">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn" disabled={form.submitting}>
            {form.submitting ? <><span className="spinner" /> Posting</> : "Post bet"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
